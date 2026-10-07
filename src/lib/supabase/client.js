/**
 * MediSim — Supabase Client
 * ===========================
 * Single instance. Imported everywhere.
 * Initialized at the TOP of App.jsx via initSupabase().
 *
 * Supabase handles:
 *   - Auth (signup/signin/session)
 *   - Database (patients, assets, sessions, evaluations)
 *   - Storage (images, ECGs, audio, reports, radiology)
 *   - Realtime (live session state sync)
 *
 * NO separate backend needed — all DB + Storage calls go
 * directly from browser → Supabase (with RLS enforcing security).
 */

import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://vbbuoklaaocxglxrfrae.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZiYnVva2xhYW9jeGdseHJmcmFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg1ODI1NjksImV4cCI6MjA5NDE1ODU2OX0.PdoqodXz4nTJyj7-2_RaZ4jNXxQ3q38hnOG6LSXnpyg"; 

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error(
    "Missing Supabase env vars. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env"
  );
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
  realtime: {
    params: { eventsPerSecond: 10 },
  },
});

/**
 * Called ONCE at the very top of App.jsx.
 * Restores existing session from localStorage.
 */
export async function initSupabase() {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) {
    console.warn("[Supabase] Session restore error:", error.message);
    return null;
  }

  return session;
}

/** Storage bucket helpers */
export const storage = {
  /**
   * Get public URL for a pre-uploaded asset.
   * All assets are stored in Supabase Storage bucket: "clinical-assets"
   *
   * Path convention:
   *   patients/{patient_id}/photo.png
   *   patients/{patient_id}/ecg.png
   *   patients/{patient_id}/heartbeat.wav
   *   patients/{patient_id}/findings/{finding_name}.jpg
   *   patients/{patient_id}/reports/{report_type}.pdf
   *   patients/{patient_id}/radiology/{scan_name}.jpg
   */
  getAssetUrl(path) {
    const { data } = supabase.storage
      .from("clinical-assets")
      .getPublicUrl(path);
    return data.publicUrl;
  },

  getPatientPhoto(patientId) {
    return this.getAssetUrl(`patients/${patientId}/photo.png`);
  },

  getECG(patientId) {
    return this.getAssetUrl(`patients/${patientId}/ecg.png`);
  },

  getHeartbeatAudio(patientId) {
    return this.getAssetUrl(`patients/${patientId}/heartbeat.wav`);
  },

  getFindingImage(patientId, findingName) {
    return this.getAssetUrl(
      `patients/${patientId}/findings/${findingName}.jpg`
    );
  },

  getReport(patientId, reportType) {
    return this.getAssetUrl(`patients/${patientId}/reports/${reportType}.jpg`);
  },

  getRadiology(patientId, scanName) {
    return this.getAssetUrl(
      `patients/${patientId}/radiology/${scanName}.jpg`
    );
  },
};

export default supabase;