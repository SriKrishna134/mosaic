/**
 * MediSim — AuthOverlay.jsx
 * Direction: Full-bleed dark. Form floats like a surgical incision over the void.
 * No left panel. The login IS the landing page — it descends from darkness.
 */

import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";

const EASE_EXPO = [0.16, 1, 0.3, 1];

/* ── Noise grain ──────────────────────────────────────────── */
const noiseBg = `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.055'/%3E%3C/svg%3E")`;

export default function AuthOverlay({ supabase, onAuth }) {
  const [mode, setMode]       = useState("login");
  const [form, setForm]       = useState({ email: "", password: "", name: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  const containerRef          = useRef(null);
  const ecgRef                = useRef(null);

  /* ── GSAP ECG pulse ─────────────────────────────────────── */
  useGSAP(() => {
    if (!ecgRef.current) return;
    gsap.fromTo(ecgRef.current,
      { strokeDashoffset: 500 },
      { strokeDashoffset: 0, duration: 2.8, ease: "power2.inOut", repeat: -1, repeatDelay: 2 }
    );
  }, { scope: containerRef });

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (mode === "login") {
        const { data, error: err } = await supabase.auth.signInWithPassword({
          email: form.email, password: form.password,
        });
        if (err) throw err;
        onAuth(data.user);
      } else {
        const { data, error: err } = await supabase.auth.signUp({
          email: form.email, password: form.password,
          options: { data: { full_name: form.name } },
        });
        if (err) throw err;
        if (data.user) onAuth(data.user);
        else setError("Check your email to confirm your account.");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      ref={containerRef}
      style={{
        position:       "fixed",
        inset:          0,
        background:     "var(--ground)",
        backgroundImage: noiseBg,
        overflow:       "hidden",
        display:        "flex",
        alignItems:     "center",
        justifyContent: "center",
      }}
    >
      {/* ── Structural grid lines ───────────────────────────── */}
      <motion.div
        initial={{ scaleY: 0, opacity: 0 }}
        animate={{ scaleY: 1, opacity: 1 }}
        transition={{ duration: 1.4, delay: 0.1, ease: EASE_EXPO, transformOrigin: "top" }}
        style={{
          position:   "absolute",
          left:       "clamp(28px,5vw,64px)",
          top:        "7vh",
          bottom:     "7vh",
          width:      1,
          background: "var(--bone-5)",
        }}
      />
      <motion.div
        initial={{ scaleY: 0, opacity: 0 }}
        animate={{ scaleY: 1, opacity: 1 }}
        transition={{ duration: 1.4, delay: 0.15, ease: EASE_EXPO, transformOrigin: "bottom" }}
        style={{
          position:   "absolute",
          right:      "clamp(28px,5vw,64px)",
          top:        "7vh",
          bottom:     "7vh",
          width:      1,
          background: "var(--bone-5)",
        }}
      />
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 1.0, delay: 0.2, ease: EASE_EXPO, transformOrigin: "left" }}
        style={{
          position:   "absolute",
          top:        "7vh",
          left:       "clamp(28px,5vw,64px)",
          right:      "clamp(28px,5vw,64px)",
          height:     1,
          background: "var(--bone-5)",
        }}
      />
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 1.0, delay: 0.2, ease: EASE_EXPO, transformOrigin: "right" }}
        style={{
          position:   "absolute",
          bottom:     "7vh",
          left:       "clamp(28px,5vw,64px)",
          right:      "clamp(28px,5vw,64px)",
          height:     1,
          background: "var(--bone-5)",
        }}
      />

      {/* ── Top-left label ─────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5, duration: 0.8 }}
        style={{
          position:   "absolute",
          top:        "calc(7vh + 14px)",
          left:       "clamp(28px,5vw,64px)",
          fontFamily: "var(--mono)",
          fontSize:   9,
          color:      "var(--bone-5)",
          letterSpacing: "0.18em",
        }}
      >
        MEDISIM — ACCESS TERMINAL
      </motion.div>

      {/* ── Top-right mode indicator ────────────────────────── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6, duration: 0.8 }}
        style={{
          position:   "absolute",
          top:        "calc(7vh + 14px)",
          right:      "clamp(28px,5vw,64px)",
          fontFamily: "var(--mono)",
          fontSize:   9,
          color:      "var(--blood)",
          letterSpacing: "0.18em",
        }}
      >
        {mode === "login" ? "AUTHENTICATE" : "REGISTER"}
      </motion.div>

      {/* ── Background text — bleed-through manifesto ──────── */}
      <div style={{
        position:   "absolute",
        inset:      0,
        display:    "flex",
        alignItems: "center",
        justifyContent: "center",
        pointerEvents: "none",
        userSelect: "none",
        overflow:   "hidden",
      }}>
        <span style={{
          fontFamily:    "var(--condensed)",
          fontWeight:    900,
          fontSize:      "clamp(120px,22vw,280px)",
          color:         "transparent",
          WebkitTextStroke: "1px rgba(232,226,212,0.03)",
          textTransform: "uppercase",
          letterSpacing: "-0.05em",
          lineHeight:    1,
          whiteSpace:    "nowrap",
        }}>
          MEDISIM
        </span>
      </div>

      {/* ── Ambient orbs ────────────────────────────────────── */}
      <div style={{
        position:      "absolute",
        top:           "10%",
        right:         "8%",
        width:         "clamp(160px,22vw,340px)",
        height:        "clamp(160px,22vw,340px)",
        borderRadius:  "50%",
        background:    "radial-gradient(circle, rgba(204,34,0,0.04) 0%, transparent 70%)",
        pointerEvents: "none",
      }}/>
      <div style={{
        position:      "absolute",
        bottom:        "12%",
        left:          "5%",
        width:         "clamp(120px,16vw,260px)",
        height:        "clamp(120px,16vw,260px)",
        borderRadius:  "50%",
        background:    "radial-gradient(circle, rgba(26,122,58,0.035) 0%, transparent 70%)",
        pointerEvents: "none",
      }}/>

      {/* ── ECG strip — bottom right ────────────────────────── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.0, duration: 1.0 }}
        style={{
          position: "absolute",
          bottom:   "calc(7vh + 20px)",
          right:    "clamp(28px,5vw,64px)",
          width:    "min(280px,28vw)",
        }}
      >
        <svg viewBox="0 0 280 32" width="100%" height="24" style={{ display: "block" }}>
          {[8, 16, 24].map(y => (
            <line key={y} x1="0" y1={y} x2="280" y2={y}
              stroke="rgba(26,122,58,0.09)" strokeWidth="0.5"/>
          ))}
          <path
            ref={ecgRef}
            d="M0,16 L20,16 L24,16 L27,5 L30,27 L33,1 L36,31 L39,16 L70,16 L105,16 L108,5 L111,27 L114,1 L117,31 L120,16 L150,16 L185,16 L188,5 L191,27 L194,1 L197,31 L200,16 L230,16 L280,16"
            fill="none"
            stroke="rgba(26,122,58,0.5)"
            strokeWidth="1.0"
            strokeLinecap="round"
            strokeDasharray="500"
          />
        </svg>
      </motion.div>

      {/* ── THE FORM — surgical incision floating panel ─────── */}
      <motion.div
        initial={{ opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.85, delay: 0.35, ease: EASE_EXPO }}
        style={{
          position:        "relative",
          zIndex:          10,
          width:           "min(400px,90vw)",
          padding:         "clamp(32px,5vh,52px) clamp(28px,4vw,44px)",
          background:      "rgba(13,12,11,0.0)",
          border:          "1px solid var(--bone-5)",
          borderTop:       "2px solid var(--blood)",
        }}
      >
        {/* Header */}
        <div style={{ marginBottom: "clamp(32px,5vh,48px)" }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: EASE_EXPO }}
            >
              <div style={{
                fontFamily:    "var(--condensed)",
                fontWeight:    900,
                fontSize:      "clamp(32px,5vw,52px)",
                color:         "var(--bone)",
                textTransform: "uppercase",
                letterSpacing: "-0.04em",
                lineHeight:    0.9,
                marginBottom:  12,
              }}>
                {mode === "login" ? "SIGN IN" : "REGISTER"}
              </div>
              <div style={{
                fontFamily:    "var(--mono)",
                fontSize:      10,
                color:         "var(--bone-4)",
                letterSpacing: "0.14em",
                textTransform: "uppercase",
              }}>
                {mode === "login"
                  ? "Continue your clinical training"
                  : "Begin your clinical simulation"}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Fields */}
        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <AnimatePresence>
            {mode === "register" && (
              <motion.div
                key="name"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3, ease: EASE_EXPO }}
                style={{ overflow: "hidden" }}
              >
                <AuthField
                  label="FULL NAME"
                  placeholder="Dr. Jane Smith"
                  value={form.name}
                  onChange={v => setForm(f => ({ ...f, name: v }))}
                />
              </motion.div>
            )}
          </AnimatePresence>

          <AuthField
            label="EMAIL"
            type="email"
            placeholder="you@hospital.edu"
            value={form.email}
            onChange={v => setForm(f => ({ ...f, email: v }))}
          />
          <AuthField
            label="PASSWORD"
            type="password"
            placeholder="••••••••"
            value={form.password}
            onChange={v => setForm(f => ({ ...f, password: v }))}
          />

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                style={{
                  padding:       "10px 14px",
                  borderLeft:    "2px solid var(--blood)",
                  background:    "var(--blood-dim)",
                  fontFamily:    "var(--mono)",
                  fontSize:      10,
                  color:         "var(--blood)",
                  letterSpacing: "0.06em",
                }}
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Submit */}
          <motion.button
            type="submit"
            disabled={loading}
            whileHover={{ backgroundColor: "var(--bone)", color: "var(--ground)" }}
            whileTap={{ scale: 0.98 }}
            style={{
              width:         "100%",
              padding:       "15px 20px",
              background:    "transparent",
              border:        "1px solid var(--bone-4)",
              color:         "var(--bone)",
              fontFamily:    "var(--condensed)",
              fontWeight:    700,
              fontSize:      13,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              cursor:        loading ? "not-allowed" : "pointer",
              opacity:       loading ? 0.5 : 1,
              transition:    "background 0.25s, color 0.25s",
              display:       "flex",
              alignItems:    "center",
              justifyContent: "center",
              gap:            10,
            }}
          >
            {loading ? (
              <>
                <div style={{
                  width: 12, height: 12,
                  border: "1.5px solid var(--bone-4)",
                  borderTopColor: "var(--bone)",
                  borderRadius: "50%",
                  animation: "spin 0.7s linear infinite",
                }}/>
                ACCESSING…
              </>
            ) : (
              mode === "login" ? "ENTER →" : "CREATE →"
            )}
          </motion.button>

          {/* Mode switch */}
          <div style={{ textAlign: "center" }}>
            <button
              type="button"
              onClick={() => { setMode(m => m === "login" ? "register" : "login"); setError(""); }}
              style={{
                all:           "unset",
                cursor:        "pointer",
                fontFamily:    "var(--mono)",
                fontSize:      9,
                color:         "var(--bone-4)",
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                textDecoration: "underline",
                textDecorationColor: "var(--bone-5)",
                textUnderlineOffset: "3px",
              }}
            >
              {mode === "login" ? "No account? Register" : "Have an account? Sign in"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

/* ── AuthField subcomponent ──────────────────────────────── */
function AuthField({ label, type = "text", placeholder, value, onChange }) {
  const [focused, setFocused] = useState(false);

  return (
    <div>
      <div style={{
        fontFamily:    "var(--mono)",
        fontSize:      9,
        color:         focused ? "var(--bone-3)" : "var(--bone-5)",
        letterSpacing: "0.18em",
        textTransform: "uppercase",
        marginBottom:  8,
        transition:    "color 0.2s",
      }}>
        {label}
      </div>
      <div style={{ position: "relative" }}>
        <input
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={e => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          required
          style={{
            width:         "100%",
            padding:       "12px 0",
            background:    "transparent",
            border:        "none",
            borderBottom:  `1px solid ${focused ? "var(--bone-3)" : "var(--bone-5)"}`,
            color:         "var(--bone)",
            fontFamily:    "var(--condensed)",
            fontWeight:    300,
            fontSize:      16,
            letterSpacing: "-0.01em",
            outline:       "none",
            transition:    "border-color 0.25s",
          }}
        />
        {/* Animated focus line */}
        <div style={{
          position:       "absolute",
          bottom:         0,
          left:           0,
          height:         1,
          width:          focused ? "100%" : "0%",
          background:     "var(--bone)",
          transition:     "width 0.35s cubic-bezier(0.16,1,0.3,1)",
          pointerEvents:  "none",
        }}/>
      </div>
    </div>
  );
}