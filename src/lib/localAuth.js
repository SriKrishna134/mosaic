import { bytesToHex } from "./entropy";

/**
 * Tiny in-browser account store used by the demo login page when no
 * Supabase credentials are configured, so the demo always works.
 * DEMO ONLY — real systems hash server-side with a salted, slow KDF.
 */
const KEY = "mosaic-demo-users";
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } };
const save = (u) => { try { localStorage.setItem(KEY, JSON.stringify(u)); } catch { /* ignore */ } };

async function hash(pw) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pw));
  return bytesToHex(new Uint8Array(d));
}

export async function localSignUp(email, password) {
  const users = load();
  const id = email.trim().toLowerCase();
  if (users[id]) throw new Error("An account with this email already exists.");
  users[id] = await hash(password);
  save(users);
}

export async function localSignIn(email, password) {
  const users = load();
  const id = email.trim().toLowerCase();
  if (!users[id] || users[id] !== (await hash(password))) throw new Error("Invalid email or password.");
}