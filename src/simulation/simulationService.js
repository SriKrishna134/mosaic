/**
 * MediSim — Simulation Service
 * =============================
 * Manages the full clinical simulation session lifecycle.
 *
 * Session state is stored in:
 *   - Supabase: simulation_sessions + conversation_turns (persistent)
 *   - React state (Zustand store): active session in-memory for speed
 *
 * Clinical flow stages (from PDF):
 *   chief_complaint → history_taking → associated_symptoms →
 *   past_history → personal_history → family_history →
 *   general_examination → head_to_toe → systemic_examination →
 *   investigations → provisional_diagnosis → differential →
 *   final_diagnosis → treatment
 */

import supabase from "../../lib/supabase/client.js";
import {
  streamPatientResponse,
  getPatientResponse,
  analyzeProgress,
  getSuggestion,
} from "../../lib/ai/client.js";

export const FLOW_STAGES = [
  { id: "chief_complaint",     label: "Chief Complaint",         icon: "💬" },
  { id: "history_taking",      label: "History of Illness",      icon: "📋" },
  { id: "associated_symptoms", label: "Associated Symptoms",     icon: "🔗" },
  { id: "past_history",        label: "Past History",            icon: "📁" },
  { id: "personal_history",    label: "Personal History",        icon: "👤" },
  { id: "family_history",      label: "Family History",          icon: "👨‍👩‍👧" },
  { id: "general_examination", label: "General Examination",     icon: "🔍" },
  { id: "head_to_toe",         label: "Head-to-Toe Exam",        icon: "🫀" },
  { id: "systemic_examination", label: "Systemic Examination",   icon: "🩺" },
  { id: "investigations",      label: "Investigations",          icon: "🧪" },
  { id: "provisional_diagnosis", label: "Provisional Diagnosis", icon: "💡" },
  { id: "differential",        label: "Differential Diagnosis",  icon: "⚖️" },
  { id: "final_diagnosis",     label: "Final Diagnosis",         icon: "✅" },
];

// ─── Start a new simulation session ──────────────────────────────────
export async function startSession(userId, patientId, patientData) {
  const { data: session, error } = await supabase
    .from("simulation_sessions")
    .insert({
      user_id: userId,
      patient_id: patientId,
      specialty: patientData.specialty,
      difficulty: patientData.difficulty,
      status: "active",
      current_stage: "chief_complaint",
      patient_name: patientData.name,
      patient_age: patientData.age,
      patient_sex: patientData.sex,
      chief_complaint: patientData.chiefComplaint,
      vitals_json: patientData.vitals,
      started_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to start session: ${error.message}`);
  return session;
}

// ─── Send a message and get patient response ──────────────────────────
export async function sendMessage({
  sessionId,
  patientData,
  history,
  studentMessage,
  onToken,        // callback for streaming tokens
  onComplete,     // callback when full response arrives
}) {
  // 1. Save student's message to DB
  const turnNumber = history.length + 1;
  await saveTurn(sessionId, {
    role: "user",
    content: studentMessage,
    turn_number: turnNumber,
    input_type: "question",
  });

  // 2. Stream patient response (token by token for realistic UX)
  let patientResponse = "";

  if (onToken) {
    await streamPatientResponse(
      patientData,
      history,
      studentMessage,
      onToken,
      (fullText) => {
        patientResponse = fullText;
        onComplete?.(fullText);
      }
    );
  } else {
    patientResponse = await getPatientResponse(patientData, history, studentMessage);
    onComplete?.(patientResponse);
  }

  // 3. Save patient response to DB
  await saveTurn(sessionId, {
    role: "assistant",
    content: patientResponse,
    turn_number: turnNumber + 1,
    input_type: "patient_response",
  });

  // 4. Update session turn count
  await supabase
    .from("simulation_sessions")
    .update({ total_turns: turnNumber + 1, updated_at: new Date().toISOString() })
    .eq("id", sessionId);

  return patientResponse;
}

// ─── Save a conversation turn ──────────────────────────────────────────
async function saveTurn(sessionId, turn) {
  const { error } = await supabase.from("conversation_turns").insert({
    session_id: sessionId,
    role: turn.role,
    content: turn.content,
    turn_number: turn.turn_number,
    input_type: turn.input_type,
    created_at: new Date().toISOString(),
  });
  if (error) console.error("[Session] Save turn error:", error.message);
}

// ─── Update session stage ─────────────────────────────────────────────
export async function updateStage(sessionId, newStage) {
  await supabase
    .from("simulation_sessions")
    .update({
      current_stage: newStage,
      updated_at: new Date().toISOString(),
    })
    .eq("id", sessionId);
}

// ─── Log investigation ordered ────────────────────────────────────────
export async function logInvestigation(sessionId, investigationType) {
  const { data: session } = await supabase
    .from("simulation_sessions")
    .select("investigations_ordered")
    .eq("id", sessionId)
    .single();

  const existing = session?.investigations_ordered || [];
  if (!existing.includes(investigationType)) {
    await supabase
      .from("simulation_sessions")
      .update({
        investigations_ordered: [...existing, investigationType],
        updated_at: new Date().toISOString(),
      })
      .eq("id", sessionId);
  }
}

// ─── Get stage suggestion ─────────────────────────────────────────────
export async function getNextStageSuggestion(history, currentStage) {
  const stageIdx = FLOW_STAGES.findIndex((s) => s.id === currentStage);
  const nextStages = FLOW_STAGES.slice(stageIdx + 1, stageIdx + 4).map((s) => s.label);

  return getSuggestion(history, currentStage, nextStages);
}

// ─── Analyze progress ─────────────────────────────────────────────────
export async function checkProgress(history, keyTopics) {
  return analyzeProgress(history, keyTopics);
}

// ─── Load session history ─────────────────────────────────────────────
export async function loadSessionHistory(sessionId) {
  const { data, error } = await supabase
    .from("conversation_turns")
    .select("role, content, input_type, created_at")
    .eq("session_id", sessionId)
    .order("turn_number");

  if (error) return [];
  return (data || []).map((t) => ({
    role: t.role,
    content: t.content,
    type: t.input_type,
  }));
}

// ─── End session ──────────────────────────────────────────────────────
export async function endSession(sessionId) {
  await supabase
    .from("simulation_sessions")
    .update({
      status: "completed",
      completed_at: new Date().toISOString(),
    })
    .eq("id", sessionId);
}