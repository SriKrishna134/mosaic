import { useEffect, useRef, useState } from "react";

/**
 * Implementation.jsx — "MOSAIC inside a real product" pitch demo.
 *
 * A mock company sign-up / sign-in page (REMP) with MOSAIC embedded
 * directly in this file. Nothing here imports from /lib or /components,
 * so this single file IS the integration you can show and explain.
 *
 * What the audience sees:   click "Generate password" -> type randomly
 *                           4 times -> a strong password fills the field.
 * What the console shows:   every step of the pipeline, in order
 *                           (open DevTools -> Console before pitching).
 *
 * Pipeline per key (x4):
 *   CSPRNG seed  +  typed text  +  keystroke timings  --SHA-256-->  fragment key
 * Then:
 *   fragment keys 1..4 --concat--> SHA-256 --counter-mode expand--> password
 *
 * DEMO NOTE: the "server" here is simulated in-browser (localStorage) and
 * stores only salt + SHA-256(salt || password). A real deployment would use
 * a server-side slow hash (Argon2id / bcrypt) and a real database.
 *
 * STYLING NOTE: only visuals changed in this version (palette, type, layout,
 * CSS animation). Every crypto / state / event function is untouched.
 */

/* ───────────────────────── config ───────────────────────── */
const BRAND = { name: "REMP", accent: "#E7B93A", bg: "#F0EBE1", card: "#F8F5EE" };
const KEY_COUNT = 4;
const SEED_BYTES = 16;
const MIN_CHARS = 8;
const PASSWORD_LENGTH = 20;
const CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*-_";
const DB_KEY = "remp_demo_accounts";

const PROMPTS = [
  "Mash the keys. Type anything that comes to mind.",
  "Now something different — a random thought, a word, a rhythm.",
  "Again. Don't plan it. The less predictable, the better.",
  "Last one. Type whatever you like, at whatever pace you like.",
];

/* ───────────────────────── visual tokens (styling only) ───────────────────────── */
const C = { cream: "#F0EBE1", paper: "#F8F5EE", ink: "#1C1A14", deep: "#1F3524", sage: "#3D5A3E", honey: "#E7B93A", clay: "#B5573B", sand: "#D9D2C3" };
const SERIF = "'Playfair Display', serif";
const SANS = "'Space Grotesk', sans-serif";
const EASE = "cubic-bezier(.19,1,.22,1)";
const TILE_COLORS = [C.honey, C.sage, C.sand, C.clay, C.deep, C.paper];

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;1,400&family=Space+Grotesk:wght@300;400;500&display=swap');
*,*::before,*::after{box-sizing:border-box}
::selection{background:rgba(61,90,62,.22)}
@keyframes rp-rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@keyframes rp-mask{from{transform:translateY(108%)}to{transform:none}}
@keyframes rp-breathe{0%,100%{transform:scale(.55);opacity:.35}50%{transform:scale(1);opacity:1}}
@keyframes rp-pulse{0%,100%{opacity:.35}50%{opacity:1}}
@keyframes rp-fade{from{opacity:0}to{opacity:1}}
.rp-rise{animation:rp-rise 1.1s ${EASE} both}
.rp-line{overflow:hidden;padding-bottom:.14em;margin-bottom:-.14em}
.rp-line>span{display:block;animation:rp-mask 1.5s ${EASE} both}
.rp-tile{animation:rp-breathe 5.5s ease-in-out infinite;animation-delay:calc(var(--i) * -.37s)}
.rp-in{transition:border-color .5s ${EASE},background .5s ${EASE}}
.rp-in:focus{border-bottom-color:${C.deep}!important;background:rgba(61,90,62,.05)!important}
.rp-in::placeholder{color:rgba(28,26,20,.32)}
.rp-btn{transition:background .6s ${EASE},color .6s ${EASE},border-color .6s ${EASE},transform .6s ${EASE}}
.rp-btn:hover:not(:disabled){transform:translateY(-1px)}
.rp-solid:hover:not(:disabled){background:${C.sage}!important}
.rp-outline:hover:not(:disabled){background:${C.deep}!important;color:${C.cream}!important;border-color:${C.deep}!important}
.rp-cur{animation:rp-pulse 1.4s ease-in-out infinite}
.rp-main{display:grid;grid-template-columns:1.15fr 1fr;align-items:center;gap:6vw;flex:1;padding:2vh 7vw 8vh}
@media (max-width:860px){.rp-main{grid-template-columns:1fr;padding-top:0}.rp-hero{display:none!important}}
@media (prefers-reduced-motion:reduce){.rp-tile,.rp-cur{animation:none}}
`;

/* ───────────────────────── crypto helpers ───────────────────────── */
const te = new TextEncoder();
const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
const randomBytes = (n) => crypto.getRandomValues(new Uint8Array(n));
const sha256 = async (b) => new Uint8Array(await crypto.subtle.digest("SHA-256", b));
const concat = (...arrs) => {
  const out = new Uint8Array(arrs.reduce((n, a) => n + a.length, 0));
  let o = 0;
  for (const a of arrs) { out.set(a, o); o += a.length; }
  return out;
};
const timingsToBytes = (t) => new Uint8Array(new Float64Array(t.length ? t : [0]).buffer);

function stats(t) {
  if (!t.length) return { count: 0, mean: 0, min: 0, max: 0, sd: 0 };
  const mean = t.reduce((a, b) => a + b, 0) / t.length;
  const sd = Math.sqrt(t.reduce((a, b) => a + (b - mean) ** 2, 0) / t.length);
  return { count: t.length, mean: +mean.toFixed(2), min: +Math.min(...t).toFixed(2), max: +Math.max(...t).toFixed(2), sd: +sd.toFixed(2) };
}

/* ───────────────────────── console narration ───────────────────────── */
const ST = {
  badge: `background:${BRAND.accent};color:#1C1A14;padding:2px 8px;border-radius:3px;font-weight:700`,
  title: `color:${BRAND.accent};font-weight:700;font-size:13px`,
  dim: "color:#8a97a6",
  val: "color:#e6edf3;font-family:monospace",
  warn: "background:#ffb454;color:#201400;padding:2px 8px;border-radius:3px;font-weight:700",
  big: `color:${BRAND.accent};font-size:18px;font-weight:800`,
};
const step = (tag, title) => console.log(`%c ${tag} %c ${title}`, ST.badge, ST.title);
const kv = (k, v) => console.log(`%c  ${String(k).padEnd(22)}%c${v}`, ST.dim, ST.val);

/** Runs when ONE round of typing is submitted: derives that fragment key. */
async function deriveFragment(i, seed, typed, timings) {
  console.group(`%c▸ KEY ${i + 1} / ${KEY_COUNT}`, ST.title);

  step("1·SEED", "System randomness (crypto.getRandomValues)");
  kv("seed (16 bytes)", hex(seed));

  step("2·TYPING", "Human entropy captured");
  kv("typed text", JSON.stringify(typed));
  kv("characters", typed.length);
  const s = stats(timings);
  kv("keystroke intervals", s.count);
  kv("mean / min / max (ms)", `${s.mean} / ${s.min} / ${s.max}`);
  kv("std deviation (ms)", s.sd);
  kv("first 12 intervals", timings.slice(0, 12).map((x) => x.toFixed(1)).join(", ") || "-");

  step("3·MIX", "material = seed ‖ utf8(text) ‖ float64(timings)");
  const material = concat(seed, te.encode(typed), timingsToBytes(timings));
  kv("material length", `${material.length} bytes`);

  step("4·HASH", "SHA-256(material) -> fragment key");
  const key = await sha256(material);
  kv(`fragment key ${i + 1}`, hex(key));
  kv("fingerprint", hex(key).slice(0, 8));

  console.groupEnd();
  return { key, fingerprint: hex(key).slice(0, 8) };
}

/** Runs once all 4 fragment keys exist: weaves them into the password. */
async function weave(fragments) {
  console.group("%c▸ WEAVE — four fragments become one password", ST.title);

  step("5·ORDER", "Fragments are concatenated in order 1→4 (order matters)");
  fragments.forEach((f, i) => kv(`fragment ${i + 1}`, f.fingerprint + "…"));

  step("6·COMBINE", "combined = SHA-256(key1 ‖ key2 ‖ key3 ‖ key4)");
  const combined = await sha256(concat(...fragments.map((f) => f.key)));
  kv("combined secret", hex(combined));

  step("7·EXPAND", "Counter-mode hash chain -> byte stream");
  const limit = 256 - (256 % CHARSET.length); // rejection sampling: no modulo bias
  let out = "", counter = 0, rejected = 0;
  while (out.length < PASSWORD_LENGTH) {
    const block = await sha256(concat(combined, new Uint8Array([counter++])));
    for (const b of block) {
      if (b >= limit) { rejected++; continue; }
      out += CHARSET[b % CHARSET.length];
      if (out.length === PASSWORD_LENGTH) break;
    }
  }
  kv("blocks used", counter);
  kv("bytes rejected (bias)", rejected);

  step("8·ENCODE", `Map bytes -> ${CHARSET.length}-symbol alphabet, ${PASSWORD_LENGTH} chars`);
  const bits = (PASSWORD_LENGTH * Math.log2(CHARSET.length)).toFixed(1);
  kv("alphabet size", CHARSET.length);
  kv("theoretical entropy", `${bits} bits`);

  console.log("%c PASSWORD GENERATED ", ST.badge);
  console.log(`%c${out}`, ST.big);
  console.log("%cNo single fragment can reproduce this. All 4 + their order are required.", ST.dim);

  console.groupEnd();
  return out;
}

/* ───────────────────────── simulated account store ───────────────────────── */
const loadDb = () => { try { return JSON.parse(localStorage.getItem(DB_KEY) || "{}"); } catch { return {}; } };
const saveDb = (db) => { try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch { /* ignore */ } };

async function registerAccount(email, password) {
  console.group("%c▸ SIGN-UP — what the server stores", ST.title);
  step("S1", "Server receives email + password over TLS (simulated)");
  const salt = randomBytes(16);
  step("S2", "Fresh random salt");
  kv("salt", hex(salt));
  step("S3", "hash = SHA-256(salt ‖ password)");
  const hash = await sha256(concat(salt, te.encode(password)));
  kv("stored hash", hex(hash));
  const db = loadDb();
  db[email.toLowerCase()] = { salt: hex(salt), hash: hex(hash) };
  saveDb(db);
  console.log("%cPlain password is NOT stored. Only salt + hash.", ST.dim);
  console.groupEnd();
}

async function verifyLogin(email, password) {
  console.group("%c▸ SIGN-IN — verification", ST.title);
  const rec = loadDb()[email.toLowerCase()];
  step("L1", "Look up account");
  if (!rec) { kv("result", "no such account"); console.groupEnd(); return false; }
  const salt = new Uint8Array(rec.salt.match(/../g).map((h) => parseInt(h, 16)));
  step("L2", "Recompute SHA-256(salt ‖ attempted password)");
  const attempt = hex(await sha256(concat(salt, te.encode(password))));
  kv("attempt hash", attempt);
  kv("stored hash", rec.hash);
  const ok = attempt === rec.hash;
  console.log(ok ? "%c ACCESS GRANTED " : "%c ACCESS DENIED ", ok ? ST.badge : ST.warn);
  console.groupEnd();
  return ok;
}

/* ───────────────────────── decorative mosaic (visual only) ───────────────────────── */
function Mosaic({ cols = 8, rows = 5 }) {
  return (
    <div aria-hidden style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 6, width: "100%", maxWidth: 520 }}>
      {Array.from({ length: cols * rows }).map((_, i) => (
        <div key={i} className="rp-tile"
          style={{ "--i": i, aspectRatio: "1", borderRadius: i % 7 === 0 ? "50%" : 2, background: TILE_COLORS[(i * 7 + (i >> 2)) % TILE_COLORS.length] }} />
      ))}
    </div>
  );
}

/* ───────────────────────── typing modal ───────────────────────── */
function TypingModal({ onDone, onCancel }) {
  const [round, setRound] = useState(0);
  const [typed, setTyped] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const fragments = useRef([]);
  const timings = useRef([]);
  const last = useRef(null);
  const seed = useRef(randomBytes(SEED_BYTES));

  useEffect(() => {
    console.log("%c MOSAIC ", ST.badge, "— password generation started");
    console.log("%cThe password is never produced by a single algorithm. 4 independent keys will be built from system randomness + how this user types.", ST.dim);
  }, []);

  const onKeyDown = () => {
    const now = performance.now();
    if (last.current != null) timings.current.push(now - last.current);
    last.current = now;
  };

  const submit = async () => {
    if (typed.trim().length < MIN_CHARS) { setErr(`Type at least ${MIN_CHARS} characters.`); return; }
    setErr(""); setBusy(true);
    const frag = await deriveFragment(round, seed.current, typed, [...timings.current]);
    fragments.current.push(frag);
    if (round + 1 < KEY_COUNT) {
      setRound(round + 1);
      setTyped("");
      timings.current = []; last.current = null;
      seed.current = randomBytes(SEED_BYTES);
      setBusy(false);
    } else {
      const pw = await weave(fragments.current);
      onDone(pw);
    }
  };

  return (
    <div style={S.overlay}>
      <div className="rp-rise" style={{ ...S.card, maxWidth: 520, padding: "40px 40px 34px" }}>
        {/* four mosaic tiles: filled = woven, breathing = current, sand = waiting */}
        <div style={{ display: "flex", gap: 8, marginBottom: 34 }}>
          {Array.from({ length: KEY_COUNT }).map((_, i) => (
            <div key={i} className={i === round ? "rp-cur" : ""}
              style={{ flex: 1, height: 14, borderRadius: i % 2 ? 7 : 2, transition: `background .9s ${EASE}`,
                background: i < round ? C.sage : i === round ? C.honey : C.sand }} />
          ))}
        </div>
        <p style={{ ...S.eyebrow, margin: 0 }}>Securing your password · {round + 1} of {KEY_COUNT}</p>
        <h3 key={round} className="rp-rise" style={{ margin: "14px 0 26px", fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, fontSize: "clamp(1.5rem,3vw,2rem)", lineHeight: 1.15, letterSpacing: "-0.02em", color: C.deep }}>
          {PROMPTS[round]}
        </h3>
        <textarea
          className="rp-in"
          autoFocus value={typed} disabled={busy}
          onChange={(e) => setTyped(e.target.value)} onKeyDown={onKeyDown}
          rows={4} style={{ ...S.input, resize: "none", fontFamily: SERIF, fontSize: 20, lineHeight: 1.4 }}
        />
        {err && <p role="alert" style={{ color: C.clay, fontSize: 13, fontFamily: SANS }}>{err}</p>}
        <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
          <button className="rp-btn rp-solid" onClick={submit} disabled={busy} style={S.primary}>
            {busy ? "Working…" : round + 1 < KEY_COUNT ? "Continue" : "Generate password"}
          </button>
          <button className="rp-btn rp-outline" onClick={onCancel} disabled={busy} style={S.ghost}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── page ───────────────────────── */
export default function Implementation({ onBack }) {
  const [mode, setMode] = useState("signup"); // signup | signin | welcome
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [typing, setTyping] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [user, setUser] = useState(null);

  useEffect(() => {
    console.log(`%c ${BRAND.name} × MOSAIC `, ST.badge, "implementation demo loaded");
    console.log("%cClick “Generate password” on the sign-up form and watch this console.", ST.dim);
  }, []);

  const onGenerated = (pw) => {
    setPassword(pw); setShow(true); setTyping(false);
    setMsg({ type: "ok", text: "Strong password generated." });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!email || !password) { setMsg({ type: "err", text: "Enter your email and password." }); return; }
    if (mode === "signup") {
      await registerAccount(email, password);
      setMsg({ type: "ok", text: "Account created. Now sign in with the same password." });
      setMode("signin"); setPassword(""); setShow(false);
    } else {
      const ok = await verifyLogin(email, password);
      if (ok) { setUser(email); setMode("welcome"); setMsg({ type: "", text: "" }); }
      else setMsg({ type: "err", text: "Incorrect email or password." });
    }
  };

  const switchMode = (m) => { setMode(m); setMsg({ type: "", text: "" }); setPassword(""); setShow(false); };

  return (
    <div style={S.page}>
      <style>{CSS}</style>
      {typing && <TypingModal onDone={onGenerated} onCancel={() => setTyping(false)} />}

      <header style={S.header}>
        <span style={{ fontFamily: SERIF, fontStyle: "italic", color: C.deep, fontSize: 26, letterSpacing: "-0.02em" }}>{BRAND.name}</span>
        {onBack && <button className="rp-btn rp-outline" onClick={onBack} style={S.ghost}>← Back to MOSAIC demo</button>}
      </header>

      <main className="rp-main">
        {/* left: quiet statement + breathing mosaic */}
        <section className="rp-hero" style={{ display: "flex", flexDirection: "column", gap: 44 }}>
          <h1 style={{ margin: 0, fontFamily: SERIF, fontWeight: 400, lineHeight: 1.02, letterSpacing: "-0.035em", color: C.deep, fontSize: "clamp(2.8rem,6vw,6rem)" }}>
            {["A password", "woven from", "how you type."].map((l, i) => (
              <span key={i} className="rp-line"><span style={{ animationDelay: `${0.15 + i * 0.12}s`, fontStyle: i === 2 ? "italic" : "normal" }}>{l}</span></span>
            ))}
          </h1>
          <div className="rp-rise" style={{ animationDelay: ".9s" }}><Mosaic /></div>
          <p className="rp-rise" style={{ animationDelay: "1.1s", fontFamily: SANS, fontWeight: 300, fontSize: ".95rem", lineHeight: 1.75, color: "rgba(28,26,20,.62)", maxWidth: 420, margin: 0 }}>
            Four fragments, each born from randomness and your rhythm. Only together do they become a key.
          </p>
        </section>

        {mode === "welcome" ? (
          <div className="rp-rise" style={{ ...S.card, textAlign: "center", justifySelf: "center" }}>
            <h2 style={S.h2}>Welcome to {BRAND.name}</h2>
            <p style={{ color: "rgba(28,26,20,.6)", fontFamily: SANS, fontWeight: 300 }}>Signed in as <b style={{ color: C.ink, fontWeight: 500 }}>{user}</b></p>
            <p style={{ color: C.sage, fontFamily: SANS, fontSize: 14 }}>✓ Authenticated with a MOSAIC-generated password</p>
            <button className="rp-btn rp-solid" style={S.primary} onClick={() => { setUser(null); switchMode("signin"); }}>Sign out</button>
          </div>
        ) : (
          <form onSubmit={submit} className="rp-rise" style={{ ...S.card, justifySelf: "center", animationDelay: ".4s" }}>
            <h2 style={S.h2}>{mode === "signup" ? `Create your ${BRAND.name} account` : "Sign in"}</h2>

            <label style={S.label}>Email</label>
            <input className="rp-in" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" style={S.input} />

            <label style={S.label}>Password</label>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                className="rp-in"
                type={show ? "text" : "password"} value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === "signup" ? "Generate one below" : "Your password"}
                style={{ ...S.input, flex: 1, fontFamily: "monospace", fontSize: 14 }}
              />
              <button className="rp-btn rp-outline" type="button" onClick={() => setShow(!show)} style={S.ghost}>{show ? "Hide" : "Show"}</button>
            </div>

            {mode === "signup" && (
              <button className="rp-btn rp-outline" type="button" onClick={() => setTyping(true)} style={{ ...S.ghost, marginTop: 14, width: "100%", borderColor: C.deep, color: C.deep, padding: "13px 14px" }}>
                ✦ Generate password
              </button>
            )}

            {msg.text && <p role="status" style={{ fontFamily: SANS, fontSize: 13, color: msg.type === "err" ? C.clay : C.sage }}>{msg.text}</p>}

            <button className="rp-btn rp-solid" type="submit" style={{ ...S.primary, width: "100%", marginTop: 18 }}>
              {mode === "signup" ? "Create account" : "Sign in"}
            </button>

            <p style={{ fontFamily: SANS, fontWeight: 300, fontSize: 13, color: "rgba(28,26,20,.55)", textAlign: "center", marginBottom: 0 }}>
              {mode === "signup" ? "Already have an account? " : "New here? "}
              <a href="#" onClick={(e) => { e.preventDefault(); switchMode(mode === "signup" ? "signin" : "signup"); }} style={{ color: C.deep, fontWeight: 500 }}>
                {mode === "signup" ? "Sign in" : "Create one"}
              </a>
            </p>
          </form>
        )}
      </main>
    </div>
  );
}

/* ───────────────────────── styles ───────────────────────── */
const S = {
  page: { minHeight: "100vh", display: "flex", flexDirection: "column", background: C.cream, color: C.ink, fontFamily: SANS },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "22px 7vw" },
  card: { width: "100%", maxWidth: 420, background: C.paper, border: "1px solid rgba(28,26,20,.1)", borderRadius: 4, padding: 36, boxShadow: "0 30px 80px rgba(31,53,36,.12)" },
  h2: { margin: "0 0 10px", fontFamily: SERIF, fontWeight: 400, fontSize: "1.9rem", lineHeight: 1.1, letterSpacing: "-0.03em", color: C.deep },
  eyebrow: { fontFamily: SANS, fontSize: 11, fontWeight: 500, letterSpacing: ".14em", textTransform: "uppercase", color: "rgba(28,26,20,.5)" },
  label: { display: "block", fontFamily: SANS, fontSize: 11, fontWeight: 500, letterSpacing: ".12em", textTransform: "uppercase", color: "rgba(28,26,20,.5)", margin: "22px 0 4px" },
  input: { width: "100%", padding: "12px 4px", background: "transparent", border: "none", borderBottom: "1px solid rgba(28,26,20,.28)", borderRadius: 0, color: C.ink, fontSize: 15, outline: "none", fontFamily: SANS },
  primary: { padding: "15px 30px", background: C.deep, color: C.cream, border: "none", borderRadius: 0, fontFamily: SANS, fontWeight: 500, fontSize: 13, cursor: "pointer" },
  ghost: { padding: "10px 16px", background: "transparent", color: C.deep, border: "1px solid rgba(28,26,20,.25)", borderRadius: 0, fontFamily: SANS, fontSize: 12, cursor: "pointer" },
  overlay: { position: "fixed", inset: 0, background: "rgba(240,235,225,.86)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", display: "grid", placeItems: "center", zIndex: 100, padding: 20, animation: "rp-fade .6s ease both" },
}; 