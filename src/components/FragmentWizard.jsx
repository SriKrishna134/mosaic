import { useRef, useState } from "react";
import { bytesToHex, deriveFragmentKey, hexToBytes, randomSeed } from "../lib/entropy";
import { useKeystrokeEntropy } from "../lib/useKeystrokeEntropy";
import { logCustodyEvent } from "../lib/ledger";

/**
 * Walks one fragment through its full manual lifecycle:
 *   1. seed     — a fresh CSPRNG key is generated and shown to the user
 *   2. confirm  — user copies it elsewhere and pastes it back (custody handoff)
 *   3. typing   — user free-types anything; timing + text become the
 *                 fragment's human-entropy half
 *   4. deriving — the two halves are hashed together into the fragment key
 *   5. done     — parent takes over; only an 8-char fingerprint is ever
 *                 shown, logged, or stored from here on
 *
 * Used both for the first-time sequential flow (FragmentationFlow) and
 * for "rotate this fragment" later (VaultSummary) — the mechanics are
 * identical either way, which is the point: every fragment is equally
 * replaceable, on its own schedule, without touching the others.
 */
export default function FragmentWizard({ index, sessionId, onComplete }) {
  const [step, setStep] = useState("seed");
  const [seed, setSeed] = useState(() => randomSeed(16));
  const [seedHex, setSeedHex] = useState(() => bytesToHex(seed));
  const [pasted, setPasted] = useState("");
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const entropy = useKeystrokeEntropy();
  const seedRef = useRef(seed);
  seedRef.current = seed;

  const restartSeed = () => {
    const s = randomSeed(16);
    setSeed(s);
    setSeedHex(bytesToHex(s));
    setPasted("");
    setTyped("");
    setError("");
    entropy.reset();
    setStep("seed");
  };

  const confirmPaste = () => {
    const pastedBytes = hexToBytes(pasted);
    if (pastedBytes.length !== seedRef.current.length || bytesToHex(pastedBytes) !== seedHex) {
      setError("That doesn't match the key above — copy it exactly.");
      return;
    }
    setError("");
    logCustodyEvent({ sessionId, fragmentIndex: index, action: "confirmed" });
    setStep("typing");
  };

  const finishTyping = async () => {
    if (typed.trim().length < 6) {
      setError("Type a little more — at least a few characters.");
      return;
    }
    setError("");
    setStep("deriving");
    const { key, fingerprint } = await deriveFragmentKey({
      systemSeed: seedRef.current,
      typedText: typed,
      timings: entropy.get(),
    });
    await logCustodyEvent({ sessionId, fragmentIndex: index, action: "created", fingerprint });
    setStep("done");
    onComplete({ key, fingerprint });
  };

  if (step === "seed") {
    return (
      <div className="fragment-step" data-step="seed">
        <h3>Fragment {index + 1} of 4 — its key</h3>
        <p>This is Fragment {index + 1}'s random half. Copy it.</p>
        <code>{seedHex}</code>
        <button onClick={() => navigator.clipboard?.writeText(seedHex)}>Copy key</button>
        <button onClick={() => setStep("confirm")}>I've copied it</button>
      </div>
    );
  }

  if (step === "confirm") {
    return (
      <div className="fragment-step" data-step="confirm">
        <h3>Confirm Fragment {index + 1}</h3>
        <p>Paste the key back in — this is you taking custody of it.</p>
        <input value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder="paste the key here" />
        {error && <p role="alert">{error}</p>}
        <button onClick={confirmPaste}>Confirm fragment</button>
        <button onClick={restartSeed}>Generate a different key</button>
      </div>
    );
  }

  if (step === "typing") {
    return (
      <div className="fragment-step" data-step="typing">
        <h3>Add your half</h3>
        <p>
          Type anything — mash the keys, free-write, whatever comes to mind. How you
          type it matters as much as what you type.
        </p>
        <textarea
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={entropy.onKeyDown}
          placeholder="listen carefully, and just type..."
        />
        {error && <p role="alert">{error}</p>}
        <button onClick={finishTyping}>Weave this fragment</button>
      </div>
    );
  }

  if (step === "deriving") {
    return (
      <div className="fragment-step" data-step="deriving">
        <p>Deriving Fragment {index + 1}'s key…</p>
      </div>
    );
  }

  return null; // "done" — parent now owns and displays the fingerprint
}