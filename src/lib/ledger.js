import { supabase } from "./supabaseClient";

/**
 * Writes one event to the custody_ledger table (see supabase/schema.sql).
 * Only a fingerprint is ever stored — never the fragment key itself.
 */
export async function logCustodyEvent({ sessionId, fragmentIndex, action, fingerprint }) {
  const { error } = await supabase.from("custody_ledger").insert({
    session_id: sessionId,
    fragment_index: fragmentIndex,
    action,
    fingerprint: fingerprint || null,
  });
  if (error) console.warn("[MOSAIC] ledger insert failed:", error.message);
}
 
/**
 * Subscribes to live custody events for a given session via Supabase
 * Realtime, calling onEvent(row) for each new row. Returns an unsubscribe
 * function — call it in a useEffect cleanup.
 */
export function subscribeCustodyLedger(sessionId, onEvent) {
  const channel = supabase
    .channel(`ledger-${sessionId}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "custody_ledger", filter: `session_id=eq.${sessionId}` },
      (payload) => onEvent(payload.new)
    )
    .subscribe();

  return () => supabase.removeChannel(channel);
}
