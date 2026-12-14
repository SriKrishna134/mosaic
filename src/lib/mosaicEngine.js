import { bytesToHex, deriveFragmentKey, randomSeed, weaveFragments } from "./entropy";
import { logCustodyEvent } from "./ledger";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * The "backend" of the demo login page. One click on "Generate key" runs
 * this whole pipeline:
 *
 *   for each of the 4 fragments:
 *     1. draw a fresh CSPRNG seed
 *     2. drain a slice of ambient human entropy (pointer + keystrokes)
 *     3. derive + seal the fragment key (SHA-256 of seed ‖ text ‖ timings)
 *     4. write a fingerprint-only event to the custody ledger
 *   then, ONLY if all 4 fragments are sealed, weave them into the password.
 *
 * Fewer than 4 sealed fragments → no password. That is the gate.
 *
 * onStep({ index, status, ... }) streams progress so the UI can show the
 * backend working live. status: seeding | mixing | sealed | woven
 */
export async function generateMosaicPassword({ sessionId, takeEntropy, onStep = () => {}, pace = 700, length = 20 }) {
  const fragments = [];

  for (let i = 0; i < 4; i++) {
    onStep({ index: i, status: "seeding" });
    const seed = randomSeed(16);
    await sleep(pace / 2);

    const ambient = takeEntropy();
    const samples = (ambient.text ? ambient.text.split(";").length : 0) + ambient.timings.length;
    onStep({ index: i, status: "mixing", seedPreview: bytesToHex(seed).slice(0, 8), samples });

    const { key, fingerprint } = await deriveFragmentKey({
      systemSeed: seed,
      typedText: ambient.text,
      timings: ambient.timings,
    });
    fragments.push({ key, fingerprint });
    logCustodyEvent({ sessionId, fragmentIndex: i, action: "created", fingerprint }); // fire-and-forget
    onStep({ index: i, status: "sealed", fingerprint, samples });
    await sleep(pace / 2);
  }

  // The gate: no complete set of 4 keys, no password.
  if (fragments.length !== 4 || fragments.some((f) => !f || !f.key)) {
    throw new Error("All 4 fragments must be sealed before a password can exist.");
  }

  const { password, combinedFingerprint } = await weaveFragments(fragments.map((f) => f.key), { length });
  logCustodyEvent({ sessionId, fragmentIndex: -1, action: "woven", fingerprint: combinedFingerprint });
  onStep({ index: -1, status: "woven", fingerprint: combinedFingerprint });

  return { password, fingerprint: combinedFingerprint };
}