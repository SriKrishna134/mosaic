/**
 * MediSim — AI Client (Anthropic API, called from frontend)
 * ===========================================================
 * WHY FRONTEND-DIRECT:
 *   - Zero backend deployment needed for MVP
 *   - No extra network hop (browser → Anthropic directly)
 *   - Supabase handles all data; AI handles only conversation + evaluation
 *   - In production: proxy through a Supabase Edge Function to hide the key
 *
 * WHAT THE AI DOES (per the PDF spec):
 *   1. Patient conversation — responds as patient using stored response_map
 *   2. Context tracking — remembers what student asked/missed
 *   3. Evaluation reasoning — scores student and gives debrief
 *   4. RAG-backed explanations — uses retrieved clinical data for feedback
 *
 * WHAT THE AI DOES NOT DO:
 *   ✗ Generate patient cases
 *   ✗ Create images
 *   ✗ Invent clinical findings
 *   All data comes from Supabase (prebuilt by admin)
 */

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const MODEL = "claude-sonnet-4-20250514";

/**
 * Core API call — used by all AI functions below.
 * In production wrap in a Supabase Edge Function to keep the key server-side.
 */
async function callAI({
  system,
  messages,
  maxTokens = 1024,
  temperature = 0.3,
  stream = false,
}) {
  const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("Missing VITE_ANTHROPIC_API_KEY in .env");

  const response = await fetch(ANTHROPIC_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      ...(stream && { "anthropic-streaming": "true" }),
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      temperature,
      system,
      messages,
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(`AI API error ${response.status}: ${err?.error?.message || response.statusText}`);
  }

  const data = await response.json();
  return data.content?.[0]?.text ?? "";
}

// ─── 1. PATIENT CONVERSATION ──────────────────────────────────────────
/**
 * The AI responds as the patient.
 * It ONLY uses the prebuilt patient_response_map from Supabase.
 * It will NOT invent new symptoms or findings.
 *
 * @param {Object} patientData - Full patient record from Supabase
 * @param {Array}  history     - Conversation history [{role, content}]
 * @param {string} studentMessage - What the student just said/asked
 */
export async function getPatientResponse(patientData, history, studentMessage) {
  const system = buildPatientSystemPrompt(patientData);

  const messages = [
    ...history.slice(-10), // last 10 turns for context window efficiency
    { role: "user", content: studentMessage },
  ];

  return callAI({ system, messages, maxTokens: 400, temperature: 0.5 });
}

function buildPatientSystemPrompt(patient) {
  const responseMap = patient.response_map || {};
  const responseMapText = Object.entries(responseMap)
    .map(([topic, answer]) => `  ${topic}: "${answer}"`)
    .join("\n");

  return `You are roleplaying as a patient in a clinical medical simulation for student training.

PATIENT PROFILE:
Name: ${patient.name}
Age: ${patient.age} years old
Sex: ${patient.sex}
Occupation: ${patient.occupation}
Chief Complaint: ${patient.chief_complaint}
Personality/Tone: ${patient.emotional_tone || "cooperative, slightly anxious"}

APPROVED RESPONSE MAP (you ONLY share information from this list when asked):
${responseMapText}

STRICT RULES:
1. You are a patient — NOT a doctor. Speak in simple, non-medical language.
2. ONLY reveal information when the student specifically asks about it.
3. If asked something not in your response map → say "I'm not sure, doctor" or "I haven't noticed that."
4. NEVER volunteer diagnosis hints. NEVER say things like "I think it's my liver."
5. If student asks about examination findings (e.g., "do you have clubbing?") → say "You'd have to examine me for that, doctor."
6. Stay in character. Show appropriate anxiety, pain, or concern based on your emotional tone.
7. Keep responses SHORT — 1-3 sentences like a real patient would speak.
8. Do NOT break character or mention you are an AI.`;
}

// ─── 2. CONTEXT TRACKER ───────────────────────────────────────────────
/**
 * Analyzes the conversation so far and returns what the student has
 * covered vs missed at any point in the flow.
 *
 * @param {Array}  history   - Full conversation history
 * @param {Array}  keyTopics - Expected topics admin defined for this case
 * @returns {Object} { covered: [], missed: [], flow_stage: string }
 */
export async function analyzeProgress(history, keyTopics) {
  const conversationText = history
    .map((t) => `${t.role === "user" ? "Student" : "Patient"}: ${t.content}`)
    .join("\n");

  const system = `You are a clinical education analyzer. 
Analyze a student-patient conversation and determine which clinical topics have been covered.
Return ONLY valid JSON. No markdown, no explanation.`;

  const userMsg = `Key topics the student should cover: ${JSON.stringify(keyTopics)}

Conversation so far:
${conversationText}

Return JSON:
{
  "covered": ["topic1", "topic2"],
  "missed": ["topic3"],
  "flow_stage": "history_taking|examination|investigations|diagnosis",
  "questions_asked": 0,
  "clinical_depth": "superficial|adequate|thorough"
}`;

  const raw = await callAI({
    system,
    messages: [{ role: "user", content: userMsg }],
    maxTokens: 500,
    temperature: 0.1,
  });

  try {
    return JSON.parse(raw);
  } catch {
    return { covered: [], missed: keyTopics, flow_stage: "history_taking", questions_asked: 0, clinical_depth: "superficial" };
  }
}

// ─── 3. EVALUATION ENGINE ─────────────────────────────────────────────
/**
 * Full AI mentor debrief after student submits diagnosis.
 * RAG context (from Pinecone or pgvector) is passed IN here —
 * this function uses it to ground the evaluation in evidence.
 *
 * @param {Object} params
 *   - patientData: full patient record
 *   - history: conversation history
 *   - studentDiagnosis: string
 *   - ragContext: string (retrieved clinical evidence)
 *   - keyFindings: array (admin-defined key findings)
 *   - missedClues: array (admin-defined missed clue logic)
 */
export async function evaluateDiagnosis({
  patientData,
  history,
  studentDiagnosis,
  ragContext,
  keyFindings,
  missedClues,
}) {
  const conversationText = history
    .map((t) => `${t.role === "user" ? "Student" : "Patient"}: ${t.content}`)
    .join("\n");

  const system = `You are a senior clinical educator evaluating a medical student's diagnostic performance.
Be rigorous but supportive. Your feedback must be clinically precise.
Return ONLY valid JSON. No markdown.`;

  const userMsg = `CASE:
Patient: ${patientData.name}, ${patientData.age}yo ${patientData.sex}
Chief complaint: ${patientData.chief_complaint}
Actual diagnosis: ${patientData.correct_diagnosis}
Differentials: ${JSON.stringify(patientData.differential_diagnoses || [])}
Key findings student should have identified: ${JSON.stringify(keyFindings || [])}
Admin-defined missed clue logic: ${JSON.stringify(missedClues || [])}

CLINICAL EVIDENCE (RAG-retrieved):
${ragContext || "No additional context retrieved."}

CONVERSATION:
${conversationText}

STUDENT'S DIAGNOSIS: "${studentDiagnosis}"

Evaluate and return JSON:
{
  "scores": {
    "history_taking": <0-25>,
    "examination_approach": <0-20>,
    "diagnostic_accuracy": <0-30>,
    "clinical_reasoning": <0-15>,
    "management_awareness": <0-10>,
    "total": <0-100>
  },
  "grade": "Excellent|Good|Satisfactory|Needs Improvement|Unsatisfactory",
  "diagnosis_correct": <true|false|"partial">,
  "correct_diagnosis": "${patientData.correct_diagnosis}",
  "what_student_got_right": ["..."],
  "what_student_missed": ["..."],
  "critical_missed_findings": ["..."],
  "improvement_plan": ["specific advice 1", "specific advice 2"],
  "clinical_pearl": "One key teaching point",
  "rag_insights": ["Evidence-based insight from retrieved context"],
  "encouragement": "Brief personalized motivational message"
}`;

  const raw = await callAI({
    system,
    messages: [{ role: "user", content: userMsg }],
    maxTokens: 2000,
    temperature: 0.2,
  });

  try {
    return JSON.parse(raw);
  } catch {
    return { error: "Evaluation parse failed", raw };
  }
}

// ─── 4. SUGGESTION ENGINE ─────────────────────────────────────────────
/**
 * After each stage, suggest next steps to the student (NO diagnosis hints).
 * Per PDF: "Additional examination options available" style nudges.
 */
export async function getSuggestion(history, currentStage, availableActions) {
  const system = `You are a clinical simulation guide.
Suggest the next clinical action to a medical student.
CRITICAL: Do NOT hint at the diagnosis. Only suggest process steps.
Keep it to ONE short sentence like "Would you like to proceed with physical examination?"`;

  const userMsg = `Current stage: ${currentStage}
Available actions: ${JSON.stringify(availableActions)}
Last student action: ${history[history.length - 1]?.content || "Just started"}

Suggest ONE neutral next step (no diagnosis hints):`;

  return callAI({
    system,
    messages: [{ role: "user", content: userMsg }],
    maxTokens: 80,
    temperature: 0.4,
  });
}

// ─── 5. STREAM (for WebSocket-like UX) ───────────────────────────────
/**
 * Streaming patient response — returns a ReadableStream for token-by-token UI.
 * Shows the "typing" effect in the chat interface.
 */
export async function streamPatientResponse(patientData, history, studentMessage, onToken, onDone) {
  const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;
  const system = buildPatientSystemPrompt(patientData);

  const response = await fetch(ANTHROPIC_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-beta": "messages-2023-12-15",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 400,
      temperature: 0.5,
      stream: true,
      system,
      messages: [
        ...history.slice(-8),
        { role: "user", content: studentMessage },
      ],
    }),
  });

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullText = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value);
    const lines = chunk.split("\n").filter((l) => l.startsWith("data: "));

    for (const line of lines) {
      try {
        const json = JSON.parse(line.slice(6));
        if (json.type === "content_block_delta") {
          const token = json.delta?.text || "";
          fullText += token;
          onToken(token);
        }
      } catch {
        // skip malformed chunks
      }
    }
  }

  onDone(fullText);
  return fullText;
}