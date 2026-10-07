/** 
 * MediSim — RAG Service (Frontend-Native via Supabase pgvector)
 * ==============================================================
 * ARCHITECTURE DECISION:
 *   Instead of a separate Python/Pinecone backend, we use:
 *   - Supabase pgvector extension (PostgreSQL vector similarity search)
 *   - OpenAI text-embedding-3-small API called from frontend
 *   - Results cached in sessionStorage for low latency
 *
 * This means:
 *   Frontend → OpenAI (embed query) → Supabase pgvector (similarity search)
 *   → Claude AI (generate answer from retrieved context)
 *
 *   Zero separate backend. Single deployment. ~200ms total latency.
 *
 * RAG is used ONLY for (per PDF spec):
 *   - Evaluation explanations (debrief after diagnosis)
 *   - Clinical reference answers
 *   - Differential diagnosis support
 *   - Educational explanations
 *
 * RAG is NOT used for patient conversation (that uses the prebuilt response_map).
 *
 * Supabase SQL needed (pgvector):
 *   CREATE EXTENSION IF NOT EXISTS vector;
 *   -- See: supabase/migrations/002_pgvector.sql
 */

import supabase from "../supabase/client.js";

const OPENAI_EMBED_URL = "https://api.openai.com/v1/embeddings";
const EMBED_MODEL = "text-embedding-3-small";
const EMBED_DIM = 1536;
const TOP_K = 6;

// ─── Embed a query string via OpenAI ─────────────────────────────────
async function embedText(text) {
  // Check sessionStorage cache first
  const cacheKey = `embed:${btoa(text.slice(0, 100))}`;
  const cached = sessionStorage.getItem(cacheKey);
  if (cached) return JSON.parse(cached);

  const apiKey = import.meta.env.VITE_OPENAI_API_KEY;
  if (!apiKey) {
    console.warn("[RAG] No OpenAI key — RAG disabled, using keyword fallback");
    return null;
  }

  const res = await fetch(OPENAI_EMBED_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ input: text.replace(/\n/g, " "), model: EMBED_MODEL }),
  });

  const data = await res.json();
  const vector = data?.data?.[0]?.embedding;
  if (vector) {
    sessionStorage.setItem(cacheKey, JSON.stringify(vector));
  }
  return vector;
}

// ─── Core RAG retrieval function ───────────────────────────────────── the main of the image of the structure of what we have! what is the structure of the reasone of what we have in the main  structural reasoning 
/**
 * Retrieves relevant clinical knowledge for a given query + specialty.
 * Queries Supabase pgvector table: clinical_knowledge
 *
 * @param {string} specialty  - e.g. "cardiology"
 * @param {string} query      - student's question or diagnosis to evaluate
 * @returns {string}          - concatenated context text for AI prompt
 */
export async function retrieveClinicalContext(specialty, query) {
  // Cache key for full RAG result
  const cacheKey = `rag:${specialty}:${query.slice(0, 80)}`;
  const cached = sessionStorage.getItem(cacheKey);
  if (cached) return cached;

  // 1. Try vector search if OpenAI key available
  const queryVector = await embedText(query);

  let docs = [];

  if (queryVector) {
    // pgvector RPC call — matches Supabase function below
    const { data, error } = await supabase.rpc("match_clinical_knowledge", {
      query_embedding: queryVector,
      match_specialty: specialty,
      match_threshold: 0.5,
      match_count: TOP_K,
    });

    if (!error && data?.length > 0) {
      docs = data;
    }
  }

  // 2. Fallback: keyword full-text search (if no OpenAI key or no vector results)
  if (docs.length === 0) {
    const { data, error } = await supabase
      .from("clinical_knowledge")
      .select("title, content, source, knowledge_type")
      .eq("specialty", specialty)
      .textSearch("content", query.split(" ").slice(0, 5).join(" | "), {
        type: "websearch",
        config: "english",
      })
      .limit(TOP_K);

    if (!error && data) {
      docs = data.map((d) => ({ ...d, similarity: 0.7 }));
    }
  }

  if (docs.length === 0) return "";

  // 3. Format context for AI prompt
  const context = docs
    .map(
      (d, i) =>
        `[Source ${i + 1} | ${d.source || "Clinical Reference"} | ${d.knowledge_type || "guideline"}]\n${d.content}`
    )
    .join("\n\n");

  sessionStorage.setItem(cacheKey, context);
  return context;
}

// ─── RAG-powered clinical Q&A ─────────────────────────────────────────
/**
 * Full RAG pipeline: embed → retrieve → generate answer.
 * Used for evaluation debrief and clinical reference questions.
 *
 * @param {string} specialty
 * @param {string} question
 * @returns {{ answer: string, sources: Array }}
 */
export async function ragAnswer(specialty, question) {
  const { callAI } = await import("../ai/client.js");

  const context = await retrieveClinicalContext(specialty, question);

  if (!context) {
    // No context retrieved — AI answers from training knowledge
    const { getPatientResponse } = await import("../ai/client.js");
    return {
      answer: await callAI({
        system: `You are a clinical educator in ${specialty}. Answer concisely and accurately.`,
        messages: [{ role: "user", content: question }],
        maxTokens: 600,
        temperature: 0.3,
      }),
      sources: [],
    };
  }

  // Build AI call inline here to avoid circular imports
  const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 800,
      temperature: 0.3,
      system: `You are a clinical educator in ${specialty}.
Answer the student's question using the retrieved medical evidence below.
Cite source numbers when referencing evidence. Be precise and educational.`,
      messages: [
        {
          role: "user",
          content: `RETRIEVED CLINICAL EVIDENCE:\n${context}\n\nQUESTION: ${question}`,
        },
      ],
    }),
  });

  const data = await res.json();
  const answer = data.content?.[0]?.text || "Unable to retrieve answer.";

  return { answer, sources: [] };
}

// ─── Knowledge seeding helpers ────────────────────────────────────────
/**
 * Called by admin panel to seed clinical knowledge into pgvector.
 * Takes a list of knowledge chunks and upserts them.
 *
 * Each chunk: { specialty, title, content, source, knowledge_type }
 * knowledge_type: "guideline" | "pubmed" | "criteria" | "protocol"
 */
export async function seedKnowledge(chunks) {
  const apiKey = import.meta.env.VITE_OPENAI_API_KEY;
  if (!apiKey) throw new Error("OpenAI key required for seeding");

  const results = [];

  for (const chunk of chunks) {
    const embedding = await embedText(chunk.content);
    if (!embedding) continue;

    const { data, error } = await supabase.from("clinical_knowledge").upsert({
      specialty: chunk.specialty,
      title: chunk.title,
      content: chunk.content,
      source: chunk.source,
      knowledge_type: chunk.knowledge_type || "guideline",
      embedding,
    });

    results.push({ chunk: chunk.title, success: !error, error: error?.message });
  }

  return results;
}