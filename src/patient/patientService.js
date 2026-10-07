/**
 * MediSim — Patient Service
 * ==========================
 * All patient data comes from Supabase (prebuilt by admin).
 * NO AI generation of patients — per PDF spec.
 *
 * Tables used:
 *   patients            — core patient metadata
 *   patient_assets      — images, ECGs, audio, reports (Supabase Storage URLs)
 *   patient_findings    — positive physical examination findings
 *   patient_dialogues   — approved AI response map
 *   patient_diagnosis   — correct diagnosis + differentials + evaluation rules
 */

import supabase, { storage } from "../../lib/supabase/client.js";

// ─── Get all available cases ──────────────────────────────────────────
export async function getAllCases(filters = {}) {
  let query = supabase
    .from("patients")
    .select(`
      id,
      case_code,
      name,
      age,
      sex,
      occupation,
      chief_complaint,
      specialty,
      difficulty,
      is_active,
      created_at
    `)
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (filters.specialty) query = query.eq("specialty", filters.specialty);
  if (filters.difficulty) query = query.eq("difficulty", filters.difficulty);

  const { data, error } = await query;
  if (error) throw new Error(`Failed to load cases: ${error.message}`);
  return data || [];
}

// ─── Get single full patient case ─────────────────────────────────────
export async function getPatientCase(patientId) {
  // 1. Core patient data
  const { data: patient, error: patientError } = await supabase
    .from("patients")
    .select("*")
    .eq("id", patientId)
    .single();

  if (patientError) throw new Error(`Patient not found: ${patientError.message}`);

  // 2. Patient findings (for head-to-toe examination)
  const { data: findings } = await supabase
    .from("patient_findings")
    .select("*")
    .eq("patient_id", patientId);

  // 3. Patient assets (storage URLs)
  const { data: assets } = await supabase
    .from("patient_assets")
    .select("*")
    .eq("patient_id", patientId);

  // 4. Patient dialogues (approved AI response map)
  const { data: dialogues } = await supabase
    .from("patient_dialogues")
    .select("*")
    .eq("patient_id", patientId)
    .order("topic");

  // 5. Diagnosis metadata (kept server-side until evaluation)
  const { data: diagnosis } = await supabase
    .from("patient_diagnosis")
    .select("*")
    .eq("patient_id", patientId)
    .single();

  // Build response_map for AI (topic → response pairs)
  const responseMap = {};
  (dialogues || []).forEach((d) => {
    responseMap[d.topic] = d.patient_response;
  });

  // Build asset map with storage URLs
  const assetMap = {};
  (assets || []).forEach((a) => {
    assetMap[a.asset_type] = {
      url: storage.getAssetUrl(a.storage_path),
      label: a.label,
      metadata: a.metadata,
    };
  });

  // Build findings map
  const findingsMap = {};
  (findings || []).forEach((f) => {
    if (!findingsMap[f.system]) findingsMap[f.system] = [];
    findingsMap[f.system].push({
      finding: f.finding_name,
      description: f.description,
      imageUrl: f.image_key ? storage.getFindingImage(patientId, f.image_key) : null,
      isPositive: f.is_positive,
    });
  });

  return {
    // Core (shown to student)
    id: patient.id,
    caseCode: patient.case_code,
    name: patient.name,
    age: patient.age,
    sex: patient.sex,
    occupation: patient.occupation,
    chiefComplaint: patient.chief_complaint,
    specialty: patient.specialty,
    difficulty: patient.difficulty,
    emotionalTone: patient.emotional_tone,
    photoUrl: storage.getPatientPhoto(patientId),
    vitals: patient.vitals_json,

    // For AI conversation layer
    responseMap,
    keyTopics: patient.key_topics || [],

    // Assets
    assets: assetMap,
    findings: findingsMap,

    // Diagnosis (partial — full details only revealed after evaluation)
    // NOTE: correct_diagnosis is passed to evaluation service, not shown to student
    _diagnosis: {
      correct: diagnosis?.correct_diagnosis,
      differentials: diagnosis?.differential_diagnoses || [],
      keyFindings: diagnosis?.key_findings || [],
      missedClues: diagnosis?.missed_clue_logic || [],
      evaluationRules: diagnosis?.evaluation_rules || {},
    },
  };
}

// ─── Get ECG data for a patient ────────────────────────────────────────
export async function getECGData(patientId) {
  const { data } = await supabase
    .from("patient_assets")
    .select("*")
    .eq("patient_id", patientId)
    .eq("asset_type", "ecg")
    .single();

  if (!data) return null;

  return {
    imageUrl: storage.getAssetUrl(data.storage_path),
    rhythm: data.metadata?.rhythm,
    bpm: data.metadata?.bpm,
    audioUrl: data.metadata?.audio_key
      ? storage.getHeartbeatAudio(patientId)
      : null,
    classification: data.metadata?.classification,
    reportText: data.metadata?.report_text,
  };
}

// ─── Get investigation result ──────────────────────────────────────────
export async function getInvestigation(patientId, investigationType) {
  // investigationType: "cbc" | "lft" | "kft" | "xray_chest" | "ecg" | "histopathology" | etc.
  const { data } = await supabase
    .from("patient_assets")
    .select("*")
    .eq("patient_id", patientId)
    .eq("asset_type", investigationType)
    .single();

  if (!data) return null;

  return {
    type: investigationType,
    imageUrl: storage.getAssetUrl(data.storage_path),
    reportText: data.metadata?.report_text || null,
    findings: data.metadata?.findings || [],
    label: data.label,
  };
}

// ─── Get systemic examination findings ────────────────────────────────
export async function getSystemicExamination(patientId, system, method) {
  // system: "cvs" | "respiratory" | "abdomen" | "cns" | "musculoskeletal"
  // method: "inspection" | "palpation" | "percussion" | "auscultation"
  const { data } = await supabase
    .from("patient_findings")
    .select("*")
    .eq("patient_id", patientId)
    .eq("system", system)
    .eq("examination_method", method);

  if (!data || data.length === 0) return null;

  return data.map((f) => ({
    finding: f.finding_name,
    description: f.description,
    audioUrl: f.audio_key ? storage.getAssetUrl(`patients/${patientId}/audio/${f.audio_key}`) : null,
    imageUrl: f.image_key ? storage.getFindingImage(patientId, f.image_key) : null,
    isNormal: f.is_normal,
    clinicalSignificance: f.clinical_significance,
  }));
}

// ─── Get head-to-toe examination findings ────────────────────────────
export async function getHeadToToeFindings(patientId) {
  const { data } = await supabase
    .from("patient_findings")
    .select("*")
    .eq("patient_id", patientId)
    .eq("examination_type", "head_to_toe")
    .eq("is_positive", true); // Only show positive findings — no diagnosis hints

  if (!data) return [];

  return data.map((f) => ({
    region: f.region,         // "eyes", "hands", "abdomen", "legs", etc.
    finding: f.finding_name,  // "icterus", "clubbing", "pedal_edema"
    description: f.description,
    imageUrl: f.image_key ? storage.getFindingImage(patientId, f.image_key) : null,
  }));
}