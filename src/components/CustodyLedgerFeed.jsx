import { useEffect, useState } from "react";
import { subscribeCustodyLedger } from "../lib/ledger";

/**
 * A live feed of this session's fragment lifecycle events — the
 * "you can watch it happen" witness layer, powered by Supabase Realtime.
 * Open the app in a second tab (or on a second device, once deployed)
 * to see events stream in there too.
 */
export default function CustodyLedgerFeed({ sessionId }) {
  const [events, setEvents] = useState([]);

  useEffect(() => {
    if (!sessionId) return;
    const unsubscribe = subscribeCustodyLedger(sessionId, (row) => {
      setEvents((prev) => [row, ...prev].slice(0, 20));
    });
    return unsubscribe;
  }, [sessionId]);

  if (!events.length) return null;

  return (
    <aside id="custody-ledger-feed">
      <h4>Live custody ledger</h4>
      <ul>
        {events.map((e) => (
          <li key={e.id}>
            Fragment {e.fragment_index >= 0 ? e.fragment_index + 1 : "weave"} — {e.action}
            {e.fingerprint ? ` (${e.fingerprint})` : ""}
          </li>
        ))}
      </ul>
    </aside>
  );
}