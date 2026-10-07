/**
 * MediSim AuthView.jsx  v2  "THE THRESHOLD"
 * No GSAP, no framer-motion: motion is plain CSS. Same auth logic as before.
 * Props unchanged: { onAuth }
 * Needs /public/bg-auth.jpg (you already have it). Adjust the supabase import path.
 */
import { useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";

/* ───────────── tokens (same as landing + dashboard) ───────────── */
const C = { cream: "#F0EBE1", paper: "#F8F5EE", ink: "#1C1A14", deep: "#1F3524", sage: "#3D5A3E", rust: "#C4562A" };
const SERIF = "'Playfair Display', serif";
const SANS = "'Space Grotesk', sans-serif";
const EASE = "cubic-bezier(.19,1,.22,1)";
const CONFIG = {
  OPENROUTER_API_KEY: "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",
  SUPABASE_URL:      "https://vbbuoklaaocxglxrfrae.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZiYnVva2xhYW9jeGdseHJmcmFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg1ODI1NjksImV4cCI6MjA5NDE1ODU2OX0.PdoqodXz4nTJyj7-2_RaZ4jNXxQ3q38hnOG6LSXnpyg",
  ADD_PATIENT_SECRET_ROUTE: "addpatient",
  ADD_PATIENT_PASSWORD: "medisim2025",
  GEMINI_API_KEY: "AIzaSyAaZGuDEqyKgjVmzUWrLxMyb-AUvA8hnvc"
};

const supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
const FEATURES = [
  "Realistic AI patient simulations",
  "A structured clinical examination flow",
  "Evidence-based evaluation and scoring",
];

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;1,400&family=Space+Grotesk:wght@300;400;500&display=swap');
.au-root *,.au-root *::before,.au-root *::after{box-sizing:border-box;margin:0;padding:0}
.au-root button,.au-root input{font-family:${SERIF}, font-style:"italic"}
.au-inp{width:100%;background:none;border:none;border-bottom:1px solid rgba(28,26,20,.22);padding:9px 0;font-family:${SANS};font-weight:300;font-size:15px;color:${C.ink};outline:none;border-radius:0;transition:border-color .6s ${EASE}}
.au-inp:focus{border-bottom-color:${C.sage}}
.au-inp::placeholder{color:rgba(28,26,20,.32)}
.au-inp:-webkit-autofill{-webkit-box-shadow:0 0 0 100px ${C.cream} inset;-webkit-text-fill-color:${C.ink}}
.au-focus:focus-visible{outline:2px solid ${C.sage};outline-offset:3px}
.au-photo{animation:au-drift 14s ${EASE} both}
.au-ecg{stroke-dasharray:600;animation:au-ecg 6s ease-in-out infinite}
.au-mlogo{display:none}
@keyframes au-drift{from{transform:scale(1.1)}to{transform:scale(1.02)}}
@keyframes au-ecg{0%{stroke-dashoffset:600}60%,100%{stroke-dashoffset:0}}
@keyframes au-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes au-spin{to{transform:rotate(360deg)}}
@media (max-width:860px){.au-left{display:none!important}.au-mlogo{display:block}}
@media (prefers-reduced-motion:reduce){.au-photo,.au-ecg{animation:none}.au-ecg{stroke-dashoffset:0}.au-root *{transition:none!important}}
`;

/* ───────────── masked line reveal (replays when `key` changes) ───────────── */
function Lines({ lines, style, delay = 0 }) {
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const t = requestAnimationFrame(() => setVis(true));
    return () => cancelAnimationFrame(t);
  }, []);
  return (
    <div style={style}>
      {lines.map((l, i) => (
        <div key={i} style={{ overflow: "hidden", paddingBottom: ".14em", marginBottom: "-.14em" }}>
          <div style={{ transform: vis ? "none" : "translateY(108%)", transition: `transform 1.3s ${EASE} ${delay + i * 0.1}s` }}>{l}</div> 
        </div>
      ))}
    </div>
  );
}

const Spinner = () => (
  <span style={{ display: "inline-block", width: 15, height: 15, border: "1.5px solid rgba(240,235,225,.35)", borderTopColor: C.cream, borderRadius: "50%", animation: "au-spin .9s linear infinite" }} />
);

const Field = ({ id, label, children, hint }) => (
  <div>
    <label htmlFor={id} style={{ display: "block", fontFamily: SANS, fontWeight: 400, fontSize: 12, color: "rgba(28,26,20,.55)", marginBottom: 2 }}>{label}</label>
    {children}
    {hint}
  </div>
);

/* ───────────── auth view ───────────── */
export default function AuthView({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ email: "", password: "", name: "" });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const glow = useRef(null);
  const reg = mode === "register";
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true); setError(""); setNotice("");
    try {
      if (!reg) {
        const { data, error: err } = await supabase.auth.signInWithPassword({ email: form.email, password: form.password });
        if (err) throw err;
        onAuth(data.user);
      } else {
        const { data, error: err } = await supabase.auth.signUp({
          email: form.email, password: form.password,
          options: { data: { full_name: form.name } },
        });
        if (err) throw err;
        if (data.user && data.session) onAuth(data.user);
        else setNotice("Please check your email to confirm your account.");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => { setMode(reg ? "login" : "register"); setError(""); setNotice(""); };

  /* soft lamp that follows the pointer over the photograph */
  const moveGlow = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    glow.current.style.transform = `translate(${e.clientX - r.left - 260}px,${e.clientY - r.top - 260}px)`;
    glow.current.style.opacity = 1;
  };

  return (
    <div className="au-root" style={{ display: "flex", minHeight: "100vh", background: C.cream, color: C.ink }}>
      <style>{CSS}</style>

      {/* ── LEFT: photograph ── */}
      <div className="au-left" onMouseMove={moveGlow} onMouseLeave={() => (glow.current.style.opacity = 0)}
        style={{ width: "45%", position: "relative", overflow: "hidden", background: C.deep, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "5vh 4vw" }}>
        <div className="au-photo" style={{ position: "absolute", inset: 0, backgroundImage: "url('/bg-auth.jpg')", backgroundSize: "cover", backgroundPosition: "center" }} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, rgba(20,30,22,.35) 0%, rgba(20,30,22,.15) 40%, rgba(20,30,22,.7) 100%)" }} />
        <div ref={glow} style={{ position: "absolute", top: 0, left: 0, width: 520, height: 520, pointerEvents: "none", mixBlendMode: "screen", opacity: 0, transition: "opacity .9s ease",
          background: "radial-gradient(circle, rgba(255,248,235,.5) 0%, rgba(255,248,235,.14) 40%, transparent 66%)" }} />

        <div style={{ position: "relative", fontFamily: SERIF, fontStyle: "italic", fontSize: 22, color: C.cream }}>MediSim</div>

        <div style={{ position: "relative", color: C.cream }}>
          <Lines delay={0.3} lines={["The art of medicine consists of amusing", "the patient while nature cures the disease."]}
            style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: "clamp(1.3rem,2.1vw,1.9rem)", lineHeight: 1.35, letterSpacing: "-0.015em" }} />
          <div style={{ marginTop: 14, fontFamily: SANS, fontWeight: 300, fontSize: 12, opacity: 0.65 }}>Voltaire</div>

          <ul style={{ listStyle: "none", marginTop: 40, display: "flex", flexDirection: "column", gap: 10 }}>
            {FEATURES.map((f, i) => (
              <li key={f} style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: SANS, fontWeight: 300, fontSize: 13, opacity: 0, animation: `au-in 1.2s ${EASE} ${0.9 + i * 0.15}s forwards` }}>
                <span style={{ width: 16, height: 1, background: "rgba(240,235,225,.55)", display: "block", flexShrink: 0 }} />
                {f}
              </li>
            ))}
          </ul>

          <svg viewBox="0 0 300 40" width="100%" height="34" style={{ marginTop: 36, opacity: 0.55 }} aria-hidden="true">
            <path className="au-ecg" fill="none" stroke={C.cream} strokeWidth="1.1" strokeLinecap="round"
              d="M0,20 L30,20 L36,20 L40,6 L44,34 L48,2 L52,38 L56,20 L90,20 L130,20 L134,6 L138,34 L142,2 L146,38 L150,20 L184,20 L220,20 L224,6 L228,34 L232,2 L236,38 L240,20 L274,20 L300,20" />
          </svg>
        </div>
      </div>

      {/* ── RIGHT: form ── */}
      <main style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "6vh 6vw" }}>
        <div style={{ width: "100%", maxWidth: 380 }}>
          <div className="au-mlogo" style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 22, color: C.deep, marginBottom: 48 }}>MediSim</div>

          <Lines key={mode} lines={[reg ? "Create your account." : "Welcome back."]}
            style={{ fontFamily: SERIF, fontWeight: 400, fontSize: "clamp(2.2rem,3.6vw,3.2rem)", lineHeight: 1.05, letterSpacing: "-0.035em", color: C.deep }} />
          <p key={mode + "s"} style={{ marginTop: 16, fontFamily: SANS, fontWeight: 300, fontSize: 14, lineHeight: 1.65, color: "rgba(28,26,20,.6)", animation: `au-in 1s ${EASE} .25s both` }}>
            {reg ? "Join MediSim to begin practising." : "Sign in to continue your clinical training."}
          </p>

          <form onSubmit={submit} noValidate={false} style={{ marginTop: 44, display: "flex", flexDirection: "column", gap: 26 }}>
            {/* name field collapses softly */}
            <div style={{ display: "grid", gridTemplateRows: reg ? "1fr" : "0fr", transition: `grid-template-rows .9s ${EASE}`, marginBottom: reg ? 0 : -26 }}>
              <div style={{ overflow: "hidden", opacity: reg ? 1 : 0, transition: `opacity .6s ease` }}>
                <Field id="au-name" label="Full name">
                  <input id="au-name" className="au-inp" placeholder="Dr. Jane Smith" autoComplete="name"
                    value={form.name} onChange={set("name")} disabled={!reg} required={reg} />
                </Field>
              </div>
            </div>

            <Field id="au-email" label="Email">
              <input id="au-email" className="au-inp" type="email" placeholder="you@hospital.edu" autoComplete="email"
                value={form.email} onChange={set("email")} required />
            </Field>

            <Field id="au-pass" label="Password">
              <div style={{ position: "relative" }}>
                <input id="au-pass" className="au-inp" type={show ? "text" : "password"} placeholder="Enter your password"
                  autoComplete={reg ? "new-password" : "current-password"} minLength={reg ? 6 : undefined}
                  value={form.password} onChange={set("password")} required style={{ paddingRight: 48 }} />
                <button type="button" className="au-focus" onClick={() => setShow((s) => !s)} aria-pressed={show}
                  style={{ position: "absolute", right: 0, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", fontSize: 12, fontWeight: 400, color: C.sage }}>
                  {show ? "Hide" : "Show"}
                </button>
              </div>
            </Field>

            <div aria-live="polite" style={{ minHeight: 0 }}>
              {error && <div style={{ fontFamily: SANS, fontSize: 13, color: C.rust, borderLeft: `2px solid ${C.rust}`, paddingLeft: 12, lineHeight: 1.5, animation: `au-in .6s ${EASE}` }}>{error}</div>}
              {notice && <div style={{ fontFamily: SANS, fontSize: 13, color: C.sage, borderLeft: `2px solid ${C.sage}`, paddingLeft: 12, lineHeight: 1.5, animation: `au-in .6s ${EASE}` }}>{notice}</div>}
            </div>

            <button type="submit" disabled={loading} className="au-focus"
              style={{ width: "100%", display: "flex", justifyContent: "center", alignItems: "center", minHeight: 50, fontFamily: SANS, fontWeight: 500, fontSize: 13, color: C.cream, background: C.deep, border: "none", cursor: loading ? "default" : "pointer", opacity: loading ? 0.85 : 1, transition: `background .6s ${EASE}` }}
              onMouseEnter={(e) => !loading && (e.currentTarget.style.background = C.sage)} onMouseLeave={(e) => (e.currentTarget.style.background = C.deep)}>
              {loading ? <Spinner /> : reg ? "Create account" : "Sign in"}
            </button>
          </form>

          <p style={{ marginTop: 32, fontFamily: SANS, fontWeight: 300, fontSize: 13, color: "rgba(28,26,20,.55)" }}>
            {reg ? "Already registered? " : "New to MediSim? "}
            <button type="button" className="au-focus" onClick={switchMode}
              style={{ background: "none", border: "none", padding: 0, cursor: "pointer", fontSize: "inherit", fontWeight: 500, color: C.deep, borderBottom: `1px solid ${C.sage}` }}>
              {reg ? "Sign in" : "Create an account"}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}