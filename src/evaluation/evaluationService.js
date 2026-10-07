/**
 * MediSim — Evaluation Service
 * ==============================
 * Triggered when student submits their final diagnosis.
 *
 * Flow:
 *   1. Retrieve clinical context from pgvector RAG
 *   2. Load full conversation history
 *   3. Call AI evaluator with case + conversation + RAG context
 *   4. Save evaluation to Supabase
 *   5. Update user analytics
 *   6. Return structured debrief
 */

import supabase from "../../lib/supabase/client.js";
import { evaluateDiagnosis } from "../../lib/ai/client.js";
import { retrieveClinicalContext } from "../../lib/rag/retrieval.js";
import { loadSessionHistory } from "../simulation/simulationService.js";

export async function submitAndEvaluate({
  sessionId,
  patientData,
  studentDiagnosis,
  userId,
}) {
  // 1. Load full conversation history from DB
  const history = await loadSessionHistory(sessionId);

  // 2. Retrieve RAG context for this specialty + diagnosis topic
  const ragQuery = `${patientData._diagnosis?.correct} clinical presentation diagnosis criteria management ${patientData.specialty}`;
  const ragContext = await retrieveClinicalContext(patientData.specialty, ragQuery);

  // 3. AI evaluation
  const evaluation = await evaluateDiagnosis({
    patientData: {
      ...patientData,
      correct_diagnosis: patientData._diagnosis?.correct,
      differential_diagnoses: patientData._diagnosis?.differentials,
    },
    history,
    studentDiagnosis,
    ragContext,
    keyFindings: patientData._diagnosis?.keyFindings || [],
    missedClues: patientData._diagnosis?.missedClues || [],
  });

  // 4. Save to DB
  const { data: savedEval, error } = await supabase
    .from("evaluations")
    .insert({
      session_id: sessionId,
      user_id: userId,
      patient_id: patientData.id,
      specialty: patientData.specialty,
      student_diagnosis: studentDiagnosis,
      actual_diagnosis: patientData._diagnosis?.correct,
      total_score: evaluation.scores?.total || 0,
      score_breakdown: evaluation.scores,
      grade: evaluation.grade,
      evaluation_json: evaluation,
      created_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) console.error("[Evaluation] Save error:", error.message);

  // 5. Update simulation session with score
  await supabase
    .from("simulation_sessions")
    .update({
      status: "completed",
      student_diagnosis: studentDiagnosis,
      actual_diagnosis: patientData._diagnosis?.correct,
      total_score: evaluation.scores?.total || 0,
      grade: evaluation.grade,
      score_breakdown: evaluation.scores,
      evaluation_id: savedEval?.id,
      completed_at: new Date().toISOString(),
    })
    .eq("id", sessionId);

  return evaluation;
}

// ─── Load a past evaluation ───────────────────────────────────────────
export async function getEvaluation(sessionId) {
  const { data, error } = await supabase
    .from("evaluations")
    .select("*")
    .eq("session_id", sessionId)
    .single();

  if (error) return null;
  return data?.evaluation_json;
}

// ─── User performance analytics ───────────────────────────────────────
export async function getUserStats(userId) {
  const { data } = await supabase
    .from("simulation_sessions")
    .select("specialty, total_score, grade, created_at, difficulty")
    .eq("user_id", userId)
    .eq("status", "completed")
    .order("created_at", { ascending: false })
    .limit(50);

  if (!data || data.length === 0) {
    return { sessions: 0, avgScore: 0, bySpecialty: {} };
  }

  const avgScore =
    data.filter((d) => d.total_score != null).reduce((s, d) => s + d.total_score, 0) /
    data.filter((d) => d.total_score != null).length;

  const bySpecialty = {};
  data.forEach((d) => {
    if (!bySpecialty[d.specialty]) {
      bySpecialty[d.specialty] = { sessions: 0, total: 0, best: 0 };
    }
    bySpecialty[d.specialty].sessions++;
    if (d.total_score != null) {
      bySpecialty[d.specialty].total += d.total_score;
      bySpecialty[d.specialty].best = Math.max(
        bySpecialty[d.specialty].best,
        d.total_score
      );
    }
  });

  Object.keys(bySpecialty).forEach((s) => {
    bySpecialty[s].avg = Math.round(bySpecialty[s].total / bySpecialty[s].sessions);
  });

  return {
    sessions: data.length,
    avgScore: Math.round(avgScore),
    recentSessions: data.slice(0, 5),
    bySpecialty,
  };
}