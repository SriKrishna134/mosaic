import { useMemo, useState } from "react";
import Landing from "./pages/Landing";
import FragmentationFlow from "./pages/FragmentationFlow";
import VaultSummary from "./pages/VaultSummary";
import LoginDemo from "./pages/LoginDemo";

/**
 * App.jsx — MOSAIC demo shell.
 *
 * Views are switched with plain state (no router dependency), matching
 * the onEnter-callback pattern used elsewhere in this project. Swap in
 * react-router-dom later for real URLs — the page components don't
 * care either way, they just take props.
 *
 * Shared state lives here and flows down as props:
 *   - sessionId   stable id for this browser session (ties ledger rows together)
 *   - fragments   array[4] of { key: Uint8Array, fingerprint } | null
 *   - password    final woven password, once generated
 *   - account     { email } once a Supabase auth account exists
 */
export default function App() {
  const [view, setView] = useState("landing"); // landing | fragments | vault | login
  const [fragments, setFragments] = useState([null, null, null, null]);
  const [password, setPassword] = useState(null);
  const [account, setAccount] = useState(null);

  const sessionId = useMemo(
    () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    []
  );

  const setFragment = (index, fragment) =>
    setFragments((prev) => prev.map((f, i) => (i === index ? fragment : f)));

  const restart = () => {
    setFragments([null, null, null, null]);
    setPassword(null);
    setAccount(null);
    setView("landing");
  };

  return (
    <div id="mosaic-app">
      {view === "landing" && <Landing onEnter={() => setView("fragments")} />}

      {view === "fragments" && (
        <FragmentationFlow
          sessionId={sessionId}
          fragments={fragments}
          setFragment={setFragment}
          onAllFragmentsReady={() => setView("vault")}
        />
      )}

      {view === "vault" && (
        <VaultSummary
          sessionId={sessionId}
          fragments={fragments}
          setFragment={setFragment}
          password={password}
          setPassword={setPassword}
          onContinueToLogin={(acc) => {
            setAccount(acc);
            setView("login");
          }}
          onBackToFragments={() => setView("fragments")}
        />
      )}

      {view === "login" && <LoginDemo account={account} password={password} onRestart={restart} />}
    </div>
  );
}