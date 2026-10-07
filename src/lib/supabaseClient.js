/**
 * ═══════════════════════════════════════════════════════════════════════
 * CONFIG — all external links & keys live here, in one place, at the top.
 * ═══════════════════════════════════════════════════════════════════════
 *
 *  Supabase project:      https://app.supabase.com
 *  Supabase URL:           
 *  Supabase anon key:      <YOUR_SUPABASE_ANON_KEY>
 *  OpenRouter (optional,
 *  only if you later wire
 *  up free-text AI Q&A):   https://openrouter.ai/api/v1/chat/completions
 *  OpenRouter API key:     <YOUR_OPENROUTER_API_KEY>
 *
 *  This build does NOT call OpenRouter or any LLM. The single case in
 *  src/data/caseStudy.js is fully scripted — the history-taking chat
 *  matches the student's question against `core`/`gated` keyword lists
 *  and returns the patient's written reply. This keeps the simulation
 *  fast, offline-capable, and free to run. The OpenRouter endpoint is
 *  left here only as a pointer for when a second, less-scripted case
 *  needs a real model in the loop.
 *
 *  Put real values in a `.env` file (Vite: import.meta.env.VITE_*,
 *  CRA: process.env.REACT_APP_*) — never commit real keys.
 * ═══════════════════════════════════════════════════════════════════════
 *
 * ═══════════════════════════════════════════════════════════════════════
 * SQL — run once in the Supabase SQL editor to create the two tables
 * this build uses. Everything is scoped per case_code so more cases
 * can be added later without a schema change.
 * ═══════════════════════════════════════════════════════════════════════
 *
 * -- One row per attempt at a case.
 * create table if not exists case_sessions (
 *   id                uuid primary key default gen_random_uuid(),
 *   user_id           uuid references auth.users(id) on delete set null,
 *   case_code         text not null,                 -- e.g. 'RESP_COPD_001'
 *   started_at        timestamptz not null default now(),
 *   completed_at      timestamptz,
 *   student_diagnosis text,
 *   score_json        jsonb,                          -- full scoring breakdown, see scoring.js
 *   created_at        timestamptz not null default now()
 * );
 *
 * -- One row per interaction event within a session (chat question asked,
 * -- exam finding opened, investigation ordered, stage completed, etc).
 * -- Kept generic so the same table serves every stage of the flow.
 * create table if not exists case_events (
 *   id            uuid primary key default gen_random_uuid(),
 *   session_id    uuid references case_sessions(id) on delete cascade,
 *   stage         text not null,     -- 'history' | 'gpe' | 'head_to_toe' | 'systemic' | 'investigations' | 'diagnosis'
 *   event_type    text not null,     -- 'question_asked' | 'finding_opened' | 'investigation_ordered' | 'stage_complete' | 'diagnosis_submitted'
 *   payload_json  jsonb,
 *   created_at    timestamptz not null default now()
 * );
 *
 * alter table case_sessions enable row level security;
 * alter table case_events   enable row level security;
 *
 * create policy "read own sessions"  on case_sessions for select using (auth.uid() = user_id);
 * create policy "write own sessions" on case_sessions for insert with check (auth.uid() = user_id);
 * create policy "update own sessions" on case_sessions for update using (auth.uid() = user_id);
 * create policy "read own events"    on case_events for select
 *   using (session_id in (select id from case_sessions where user_id = auth.uid()));
 * create policy "write own events"   on case_events for insert
 *   with check (session_id in (select id from case_sessions where user_id = auth.uid()));
 *
 * ═══════════════════════════════════════════════════════════════════════
 */

import { createClient } from "@supabase/supabase-js";



const SUPABASE_URL  = import.meta?.env?.VITE_SUPABASE_URL  || "https://nehhsycomfembkyqdzwr.supabase.co";
const SUPABASE_ANON = import.meta?.env?.VITE_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5laGhzeWNvbWZlbWJreXFkendyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA0ODc5MDAsImV4cCI6MjEwNjA2MzkwMH0.bZENNY9za9OTdb4Cn113XpPBAA7_F4ZmKtiUQIrqAuE";

/* The app must work with zero config for local/demo use — every call
   site wraps supabase access in try/catch and treats failure as "not
   logged, keep going", never as a blocking error. */
export const supabase =
  SUPABASE_URL && SUPABASE_ANON ? createClient(SUPABASE_URL, SUPABASE_ANON) : null;

export async function startSession(userId, caseCode) {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from("case_sessions")
      .insert({ user_id: userId || null, case_code: caseCode })
      .select()
      .single();
    if (error) throw error;
    return data;
  } catch (err) {
    console.warn("[supabase] startSession skipped:", err.message);
    return null;
  }
}

export async function logEvent(sessionId, stage, eventType, payload = {}) {
  if (!supabase || !sessionId) return;
  try {
    await supabase.from("case_events").insert({
      session_id: sessionId,
      stage,
      event_type: eventType,
      payload_json: payload,
    });
  } catch (err) {
    console.warn("[supabase] logEvent skipped:", err.message);
  }
}

export async function completeSession(sessionId, studentDiagnosis, scoreJson) {
  if (!supabase || !sessionId) return;
  try {
    await supabase
      .from("case_sessions")
      .update({
        completed_at: new Date().toISOString(),
        student_diagnosis: studentDiagnosis,
        score_json: scoreJson,
      })
      .eq("id", sessionId);
  } catch (err) {
    console.warn("[supabase] completeSession skipped:", err.message);
  }
}
