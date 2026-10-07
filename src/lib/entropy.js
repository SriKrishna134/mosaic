/**
 * entropy.js
 * All cryptographic + entropy-mixing primitives for the MOSAIC demo.
 *
 * DEMO DISCLAIMER:
 * This is a teaching/demo implementation of the fragmentation idea, not
 * an audited cryptosystem. It correctly uses the Web Crypto API for
 * randomness and hashing, but keystroke-timing entropy captured in a
 * browser is weak and side-channel-observable — treat it as a *flavor*
 * input that makes each fragment unique to its session, not as your
 * actual security margin. A production system should swap this layer
 * for an audited library (e.g. real Shamir Secret Sharing) and move
 * key combination server-side or into WebAuthn/enclave-backed storage.
 */

const te = new TextEncoder();

/** Cryptographically secure random bytes — the "key" the user copies/pastes. */
export function randomSeed(bytes = 16) {
  return crypto.getRandomValues(new Uint8Array(bytes));
}

export function bytesToHex(bytes) {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function hexToBytes(hex) {
  const clean = (hex || "").trim().toLowerCase().replace(/[^0-9a-f]/g, "");
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.substr(i * 2, 2), 16);
  return out;
}

async function sha256(bytes) {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return new Uint8Array(digest);
}

function concatBytes(...arrs) {
  const len = arrs.reduce((n, a) => n + a.length, 0);
  const out = new Uint8Array(len);
  let o = 0;
  for (const a of arrs) {
    out.set(a, o);
    o += a.length;
  }
  return out;
}

/** Turns an array of keystroke-interval milliseconds into bytes. */
function timingsToBytes(timings) {
  const buf = new Float64Array(timings && timings.length ? timings : [0]);
  return new Uint8Array(buf.buffer);
}

/**
 * Derives one fragment's key from three independent sources:
 *  - systemSeed:  CSPRNG bytes (the "key" the user copies/pastes back)
 *  - typedText:   whatever the user free-typed for this fragment
 *  - timings:     ms between each keystroke while typing it
 *
 * Returns { key: Uint8Array(32), fingerprint: string }. Only the
 * fingerprint (first 8 hex chars) is ever safe to log, store, or display.
 */
export async function deriveFragmentKey({ systemSeed, typedText, timings }) {
  const material = concatBytes(systemSeed, te.encode(typedText || ""), timingsToBytes(timings));
  const key = await sha256(material);
  return { key, fingerprint: bytesToHex(key).slice(0, 8) };
}

/**
 * Weaves N fragment keys into one final secret, then expands it into a
 * human-usable password string. Order of fragments matters on purpose —
 * the same four fragments combined in a different order would weave
 * into a different password.
 */
export async function weaveFragments(fragmentKeys, { length = 20 } = {}) {
  const combined = await sha256(concatBytes(...fragmentKeys));

  // Expand with a simple counter-mode hash chain (HKDF-ish) so we have
  // enough bytes for a long, high-entropy password string.
  let pool = new Uint8Array(0);
  let counter = 0;
  while (pool.length < length * 2) {
    const block = await sha256(concatBytes(combined, new Uint8Array([counter++])));
    pool = concatBytes(pool, block);
  }

  const charset = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*-_";
  let password = "";
  for (let i = 0; i < length; i++) password += charset[pool[i] % charset.length];

  return { password, combinedFingerprint: bytesToHex(combined).slice(0, 8) };
}