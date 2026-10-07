/** 
 * MediSim — App.jsx (Complete Rewrite with All Client Changes)
 * Clinical Simulation Platform
*/

const CONFIG = {
  OPENROUTER_API_KEY: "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",
  SUPABASE_URL:      "https://vbbuoklaaocxglxrfrae.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZiYnVva2xhYW9jeGdseHJmcmFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg1ODI1NjksImV4cCI6MjA5NDE1ODU2OX0.PdoqodXz4nTJyj7-2_RaZ4jNXxQ3q38hnOG6LSXnpyg",
  ADD_PATIENT_SECRET_ROUTE: "addpatient",
  ADD_PATIENT_PASSWORD: "medisim2025",
  GEMINI_API_KEY: "AIzaSyAaZGuDEqyKgjVmzUWrLxMyb-AUvA8hnvc"
};

const MODELS = {
  PATIENT_ROLEPLAY: "meta-llama/llama-3.3-70b-instruct",
  EVALUATION:       "meta-llama/llama-3.3-70b-instruct",
  OPENROUTER_BASE:  "https://openrouter.ai/api/v1/chat/completions",
};

const MEDICAL_CONTEXT = {
  PATIENT_ACCURACY_RULES: `
MEDICAL ACCURACY RULES — STRICT SCOPE:
1. Answer ONLY what is asked. Never volunteer extra symptoms, timelines, or details the student didn't ask about.
2. For a yes/no symptom question, lead with a short "Yes" or "No, I don't have that" — add at most one short clause, and ONLY if it's explicitly in your case background. Never invent detail.
3. Every symptom you mention MUST come from your case_background or findings list, verbatim in spirit. Never introduce a symptom, timeline, or fact that isn't there.
4. Use layperson language ONLY. Never use medical terms. Never hint at or name your diagnosis.
5. Keep responses to 1–2 short sentences, max.
6. If asked something not covered in your background, say "I'm not sure" or "I haven't noticed that" — never fabricate an answer.
7. Never break character.`,
EVALUATION_RULES: `                                                                                          
EVALUATION ACCURACY RULES:
1. Be strict but fair.
2. History score: award points for SOCRATES completeness, social history, family history, drug history.
3. Examination score: award for systematic approach.
4. Investigation score: award for ordering correct investigations.
5. Diagnosis score: full marks only for correct primary diagnosis.`,
LAB_REFERENCE_RANGES: {
  "Hemoglobin": "M: 13-17 g/dL, F: 12-15 g/dL",
  "WBC": "4,000-11,000 cells/μL",
  "Platelets": "150,000-400,000 cells/μL",
  "Serum Bilirubin": "Total: 0.3-1.2 mg/dL",
  "ALT/SGPT": "7-56 U/L",
  "AST/SGOT": "10-40 U/L",
  "Serum Albumin": "3.5-5.0 g/dL",
  "Serum Creatinine": "M: 0.7-1.2 mg/dL",
  "Serum Sodium": "135-145 mEq/L",
  "Fasting Glucose": "70-100 mg/dL",
},
};

import { useEffect, useRef, useState, useCallback } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  motion,
  useInView,
  useAnimation,
  AnimatePresence,
  useScroll,
  useTransform,
} from "framer-motion";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { TextPlugin } from "gsap/TextPlugin";
import './medisim-theme.css';
import LandingPage from "./LandingPage.jsx";
import Dashboard from "./Dashboard.jsx";
import AuthView from "./AuthView.jsx";
// ADD
import HeadToToeViewer from "./HeadToToeViewer.jsx";
import AvatarStudio    from "./AvatarStudio.jsx";

gsap.registerPlugin(ScrollTrigger, TextPlugin, useGSAP);





async function generateImageWithGemini(prompt) {
  // Try imagen-3.0-fast first, fall back to gemini-2.0-flash-preview-image-generation
  const models = [
    "imagen-3.0-fast-generate-001",
    "gemini-2.0-flash-preview-image-generation",
  ];

  for (const model of models) {
    try {
      const isImagen = model.startsWith("imagen");

      const body = isImagen
        ? {
            instances: [{ prompt }],
            parameters: { sampleCount: 1, aspectRatio: "1:1" },
          }
        : {
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseModalities: ["IMAGE", "TEXT"] },
          };

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:${isImagen ? "predict" : "generateContent"}?key=${CONFIG.GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      );

      if (!res.ok) {
        const err = await res.json();
        console.warn(`Model ${model} failed:`, err?.error?.message);
        continue; // try next model
      }

      const data = await res.json();

      // Imagen response shape
      if (isImagen) {
        const b64 = data?.predictions?.[0]?.bytesBase64Encoded
          ?? data?.predictions?.[0]?.image?.bytesBase64Encoded;
        if (b64) return b64;
      }

      // Gemini generateContent response shape
      const parts = data?.candidates?.[0]?.content?.parts || [];
      for (const part of parts) {
        if (part.inlineData?.mimeType?.startsWith("image/")) {
          return part.inlineData.data; // base64
        }
      }

      console.warn(`Model ${model} returned no image data`);
    } catch (err) {
      console.warn(`Model ${model} threw:`, err.message);
    }
  }

  throw new Error("All Gemini image models failed. Check your API key billing.");
} 

// new features 
// ── Animation presets (used across components) ──────────────────────
const EASE_EXPO = [0.16, 1, 0.3, 1];
const EASE_BACK = [0.34, 1.56, 0.64, 1];

const fadeUpVariants = {
  hidden:  { opacity: 0, y: 22 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.65, delay: i * 0.08, ease: EASE_EXPO },
  }),
};

const staggerContainer = {
  hidden:  {},
  visible: { transition: { staggerChildren: 0.07, delayChildren: 0.1 } },
};

const slideInLeft = {
  hidden:  { opacity: 0, x: -32 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.7, ease: EASE_EXPO } },
};

const slideInRight = {
  hidden:  { opacity: 0, x: 32 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.7, ease: EASE_EXPO } },
};

// Reusable hook: animate when element scrolls into view
function useReveal(threshold = 0.15) {
  const ref = useRef(null);
  const controls = useAnimation();
  const inView = useInView(ref, { once: true, amount: threshold });
  useEffect(() => { if (inView) controls.start("visible"); }, [inView, controls]);
  return { ref, controls };
}





const supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);

async function callModel(modelId, systemPrompt, messages, maxTokens = 600) {
  const res = await fetch(MODELS.OPENROUTER_BASE, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${CONFIG.OPENROUTER_API_KEY}`,
      "HTTP-Referer": window.location.origin,
      "X-Title": "MediSim Clinical Platform",
    },
    body: JSON.stringify({
      model: modelId, max_tokens: maxTokens, temperature: 0.7,
      messages: [{ role: "system", content: systemPrompt }, ...messages],
    }),
  });
  if (!res.ok) { const err = await res.json(); throw new Error(err?.error?.message || `API error ${res.status}`); }
  const data = await res.json();
  return data.choices?.[0]?.message?.content || "";
}

function getCurrentRoute() {
  const hash = window.location.hash.replace("#", "").replace("/", "").toLowerCase().trim();
  const path = window.location.pathname.replace("/", "").toLowerCase().trim();
  return hash || path || "";
}

/* ═══════════════════════════════════════════════════════════════════════
   SHARED COMPONENTS
═══════════════════════════════════════════════════════════════════════ */
function Logo({ size = "md" }) {
const sizes = {
sm: { main: 16, sub: 8 },
md: { main: 22, sub: 9 },
lg: { main: 38, sub: 10 },
};
const s = sizes[size] || sizes.md;
return (
<div style={{ display: "flex", flexDirection: "column", lineHeight: 1 }}>
<span style={{
fontFamily: "var(--condensed)",
fontWeight: 900,
fontSize: s.main,
letterSpacing: "-0.04em",
textTransform: "uppercase",
color: "var(--bone)",
}}>
Medi<span style={{ color: "var(--blood)" }}>Sim</span>
</span>
{size !== "sm" && (
<span style={{
fontFamily: "var(--mono)",
fontSize: s.sub,
color: "var(--bone-3)",
letterSpacing: "0.22em",
textTransform: "uppercase",
marginTop: 3,
}}>
Clinical Simulation
</span>
)}
</div>
);
}   

// ── Wordmark — replaces Logo everywhere ──────────────────────────────
function WordMark({ size = "md", light = false }) {
  const sizes = { sm: { h1: 15, sub: 8 }, md: { h1: 20, sub: 9 }, lg: { h1: 36, sub: 10 } };
  const s = sizes[size] || sizes.md;
  return (
    <div style={{ display: "flex", flexDirection: "column", lineHeight: 1 }}>
      <span style={{
        fontFamily: "var(--display)",
        fontWeight: 800,
        fontSize: s.h1,
        letterSpacing: "-0.03em",
        color: light ? "rgba(255,255,255,0.92)" : "var(--text)",
        textTransform: "uppercase",
      }}>
        Medi<span style={{ color: "var(--accent)" }}>Sim</span>
      </span>
      {size !== "sm" && (
        <span style={{
          fontFamily: "var(--mono)",
          fontSize: s.sub,
          color: light ? "rgba(255,255,255,0.38)" : "var(--text3)",
          letterSpacing: "0.18em",
          textTransform: "uppercase",
          marginTop: 3,
        }}>
          Clinical Simulation
        </span>
      )}
    </div>
  );
}

// ── Editorial panel heading — used in ALL exam panels ───────────────
function PanelHeading({ index, title, subtitle, accent = "var(--accent)" }) {
  const { ref, controls } = useReveal(0.1);
  return (
    <motion.div
      ref={ref}
      variants={staggerContainer}
      initial="hidden"
      animate={controls}
      style={{ marginBottom: 32, paddingBottom: 20, borderBottom: "1px solid var(--border)" }}
    >
      <motion.div variants={fadeUpVariants} custom={0} style={{
        display: "flex", alignItems: "center", gap: 12, marginBottom: 10,
      }}>
        <span style={{
          fontFamily: "var(--mono)", fontSize: 9,
          color: "var(--text3)", letterSpacing: "0.18em", textTransform: "uppercase",
        }}>
          {index}
        </span>
        <div style={{ flex: 1, height: "1px", background: "var(--border)" }} />
        <span style={{
          fontFamily: "var(--mono)", fontSize: 9,
          color: accent, letterSpacing: "0.12em", textTransform: "uppercase",
        }}>
          Examination
        </span>
      </motion.div>

      <motion.h1
        variants={fadeUpVariants}
        custom={1}
        style={{
          fontFamily: "var(--display)",
          fontWeight: 800,
          fontSize: "clamp(28px, 4vw, 42px)",
          color: "var(--text)",
          letterSpacing: "-0.03em",
          lineHeight: 1.05,
          textTransform: "uppercase",
          marginBottom: subtitle ? 10 : 0,
        }}
      >
        {title}
      </motion.h1>

      {subtitle && (
        <motion.p
          variants={fadeUpVariants}
          custom={2}
          style={{
            fontFamily: "var(--sans)",
            fontSize: 13,
            color: "var(--text3)",
            lineHeight: 1.7,
            maxWidth: 420,
            fontWeight: 300,
          }}
        >
          {subtitle}
        </motion.p>
      )}
    </motion.div>
  );
}

// ── Marquee strip — thin horizontal scroll text like indigo-laboratory
function MarqueeStrip({ items, accent = "var(--accent)" }) {
  const trackRef = useRef(null);
  useGSAP(() => {
    if (!trackRef.current) return;
    const el = trackRef.current;
    const w = el.scrollWidth / 2;
    gsap.fromTo(el,
      { x: 0 },
      { x: -w, duration: 22, ease: "none", repeat: -1 }
    );
  }, []);

  const repeated = [...items, ...items, ...items];

  return (
    <div style={{
      overflow: "hidden",
      borderTop: "1px solid var(--border)",
      borderBottom: "1px solid var(--border)",
      padding: "10px 0",
      margin: "24px 0",
      background: "var(--bg2)",
    }}>
      <div ref={trackRef} style={{ display: "flex", gap: 0, whiteSpace: "nowrap" }}>
        {repeated.map((item, i) => (
          <span key={i} style={{
            fontFamily: "var(--display)",
            fontWeight: 700,
            fontSize: 11,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: i % 2 === 0 ? "var(--text3)" : accent,
            padding: "0 24px",
          }}>
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

// ── Animated metric chip ─────────────────────────────────────────────
function MetricChip({ label, value, accent = "var(--accent)", delay = 0 }) {
  const { ref, controls } = useReveal();
  return (
    <motion.div
      ref={ref}
      variants={fadeUpVariants}
      custom={delay}
      initial="hidden"
      animate={controls}
      style={{
        display: "flex", flexDirection: "column", gap: 3,
        padding: "14px 18px",
        background: "rgba(255,255,255,0.7)",
        border: "1px solid var(--border2)",
        borderTop: `2px solid ${accent}`,
        borderRadius: 10,
      }}
    >
      <span style={{
        fontFamily: "var(--display)", fontWeight: 700,
        fontSize: 26, color: accent, letterSpacing: "-0.02em", lineHeight: 1,
      }}>
        {value}
      </span>
      <span style={{
        fontFamily: "var(--mono)", fontSize: 9,
        color: "var(--text3)", letterSpacing: "0.12em", textTransform: "uppercase",
      }}>
        {label}
      </span>
    </motion.div>
  );
}

// ── Animated finding row ─────────────────────────────────────────────
function FindingRow({ label, hint, positive, negative, onPositive, onNegative, delay = 0 }) {
  const { ref, controls } = useReveal();
  return (
    <motion.div
      ref={ref}
      variants={fadeUpVariants}
      custom={delay}
      initial="hidden"
      animate={controls}
      style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "14px 0",
        borderBottom: "1px solid var(--border)",
      }}
    >
      <div style={{ flex: 1 }}>
        <div style={{
          fontFamily: "var(--sans)", fontWeight: 500,
          fontSize: 13, color: "var(--text)", marginBottom: 2,
        }}>
          {label}
        </div>
        {hint && (
          <div style={{
            fontFamily: "var(--sans)", fontSize: 11,
            color: "var(--text3)", fontWeight: 300,
          }}>
            {hint}
          </div>
        )}
      </div>
      <div style={{ display: "flex", gap: 6, flexShrink: 0, marginLeft: 16 }}>
        <motion.button
          whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
          onClick={onPositive}
          style={{
            padding: "5px 14px", borderRadius: 6, border: "1px solid",
            fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.06em",
            cursor: "pointer", transition: "all 0.15s",
            borderColor: positive ? "var(--red)" : "var(--border2)",
            background: positive ? "var(--red)" : "transparent",
            color: positive ? "#fff" : "var(--text3)",
          }}
        >
          +ve
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
          onClick={onNegative}
          style={{
            padding: "5px 14px", borderRadius: 6, border: "1px solid",
            fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.06em",
            cursor: "pointer", transition: "all 0.15s",
            borderColor: negative ? "var(--green)" : "var(--border2)",
            background: negative ? "var(--green)" : "transparent",
            color: negative ? "#fff" : "var(--text3)",
          }}
        >
          −ve
        </motion.button>
      </div>
    </motion.div>
  );
}




function Spinner({ size=20, color="var(--accent)" }) {
  return <div style={{ width:size, height:size, border:`2px solid ${color}30`, borderTopColor:color, borderRadius:"50%", animation:"spin 0.7s linear infinite", display:"inline-block" }}/>;
}

function Divider({ label }) {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:10, margin:"16px 0" }}>
      <div style={{ flex:1, height:1, background:"var(--border)" }}/>
      {label && <span style={{ fontFamily:"var(--mono)", fontSize:9, color:"var(--text3)", letterSpacing:"0.12em", textTransform:"uppercase" }}>{label}</span>}
      <div style={{ flex:1, height:1, background:"var(--border)" }}/>
    </div>
  );
}

function FieldWrap({ label, children, span }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:5, gridColumn:span?`span ${span}`:"auto" }}>
      <label className="lbl">{label}</label>
      {children}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   PATIENT SITTING SVG ANIMATION
═══════════════════════════════════════════════════════════════════════ */
function PatientSittingAnimation({ patient, talking }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"flex-end", height:"100%", paddingBottom:12, position:"relative" }}>
      {/* Room ambience */}
      <div style={{ position:"absolute", bottom:0, left:0, right:0, height:60, background:"linear-gradient(0deg, var(--bg2) 0%, transparent 100%)", borderRadius:"0 0 0 0" }}/>

      {/* Chair */}
      <svg width="180" height="80" viewBox="0 0 180 80" style={{ position:"absolute", bottom:0, zIndex:1 }}>
        <rect x="20" y="50" width="140" height="12" rx="4" fill="var(--bg4)" stroke="var(--border2)" strokeWidth="1"/>
        <rect x="20" y="62" width="10" height="18" rx="2" fill="var(--bg4)" stroke="var(--border2)" strokeWidth="0.8"/>
        <rect x="150" y="62" width="10" height="18" rx="2" fill="var(--bg4)" stroke="var(--border2)" strokeWidth="0.8"/>
        <rect x="30" y="20" width="8" height="32" rx="4" fill="var(--surface)" stroke="var(--border2)" strokeWidth="1"/>
        <rect x="142" y="20" width="8" height="32" rx="4" fill="var(--surface)" stroke="var(--border2)" strokeWidth="1"/>
      </svg>

      {/* Patient body */}
      <div className="patient-idle" style={{ position:"relative", zIndex:2, marginBottom:30 }}>
        <svg width="100" height="160" viewBox="0 0 100 160">
          {/* Legs */}
          <rect x="32" y="106" width="16" height="40" rx="6" fill="var(--bg4)" stroke="var(--border2)" strokeWidth="1"/>
          <rect x="52" y="106" width="16" height="40" rx="6" fill="var(--bg4)" stroke="var(--border2)" strokeWidth="1"/>
          <rect x="28" y="142" width="22" height="10" rx="4" fill="var(--surface)" stroke="var(--border2)" strokeWidth="0.8"/>
          <rect x="50" y="142" width="22" height="10" rx="4" fill="var(--surface)" stroke="var(--border2)" strokeWidth="0.8"/>
          {/* Body/torso */}
          <rect x="24" y="68" width="52" height="42" rx="10" fill="var(--surface2)" stroke="var(--border2)" strokeWidth="1"/>
          {/* Hospital gown lines */}
          <line x1="50" y1="72" x2="50" y2="106" stroke="var(--border)" strokeWidth="1" strokeDasharray="3,3"/>
          {/* Arms */}
          <path d={talking ? "M24 80 Q8 90 10 105" : "M24 80 Q8 88 12 100"} fill="none" stroke="var(--surface2)" strokeWidth="14" strokeLinecap="round"/>
          <path d="M76 80 Q92 88 88 100" fill="none" stroke="var(--surface2)" strokeWidth="14" strokeLinecap="round"/>
          {/* Hands */}
          <circle cx={talking?"10":"12"} cy={talking?"105":"100"} r="6" fill="var(--bg4)" stroke="var(--border2)" strokeWidth="0.8"/>
          <circle cx="88" cy="100" r="6" fill="var(--bg4)" stroke="var(--border2)" strokeWidth="0.8"/>
          {/* Neck */}
          <rect x="44" y="54" width="12" height="16" rx="4" fill="var(--bg4)" stroke="var(--border2)" strokeWidth="0.8"/>
          {/* Head */}
          <ellipse cx="50" cy="40" rx="22" ry="26" fill="var(--bg4)" stroke="var(--border2)" strokeWidth="1"/>
          {/* Hair */}
          <path d="M28 35 Q30 16 50 14 Q70 16 72 35 Q68 20 50 18 Q32 20 28 35Z" fill="var(--text3)" opacity="0.6"/>
          {/* Eyes */}
          <ellipse cx="40" cy="38" rx="4" ry="3" fill="white" opacity="0.9"/>
          <ellipse cx="60" cy="38" rx="4" ry="3" fill="white" opacity="0.9"/>
          <circle cx="41" cy="38.5" r="2" fill="var(--bg)"/>
          <circle cx="61" cy="38.5" r="2" fill="var(--bg)"/>
          {/* Blink overlay */}
          <rect x="36" y="36" width="8" height="5" rx="2" fill="var(--bg4)" className="eye-blink"/>
          <rect x="56" y="36" width="8" height="5" rx="2" fill="var(--bg4)" className="eye-blink" style={{ animationDelay:"0.05s" }}/>
          {/* Nose */}
          <path d="M48 44 Q50 48 52 44" fill="none" stroke="var(--text3)" strokeWidth="1.2" strokeLinecap="round"/>
          {/* Mouth */}
          {talking ? (
            <ellipse cx="50" cy="52" rx="5" ry="3" fill="var(--bg)" stroke="var(--text3)" strokeWidth="1"/>
          ) : (
            <path d="M44 52 Q50 56 56 52" fill="none" stroke="var(--text3)" strokeWidth="1.2" strokeLinecap="round"/>
          )}
          {/* Jaundice tinge (yellow tint on sclera) */}
          <ellipse cx="40" cy="38" rx="4" ry="3" fill="rgba(245,158,11,0.2)" opacity="0.8"/>
          <ellipse cx="60" cy="38" rx="4" ry="3" fill="rgba(245,158,11,0.2)" opacity="0.8"/>
        </svg>
      </div>

      {/* Name tag */}
      <div style={{ position:"absolute", bottom:68, left:"50%", transform:"translateX(-50%)", whiteSpace:"nowrap",
        background:"var(--surface)", border:"1px solid var(--border2)", borderRadius:4, padding:"3px 10px",
        fontFamily:"var(--mono)", fontSize:10, color:"var(--text2)", zIndex:10 }}>
        {patient?.name || "Patient"} · {patient?.age}y
      </div>

      {/* Vital monitor on side */}
      <div style={{ position:"absolute", right:0, top:8, width:72 }}>
        <div className="monitor-screen" style={{ padding:"6px 8px" }}>
          <div style={{ fontFamily:"var(--mono)", fontSize:8, color:"var(--green)", marginBottom:2, letterSpacing:"0.1em" }}>VITAL</div>
          <svg viewBox="0 0 60 24" width="100%">
            <path d="M0,12 L8,12 L10,12 L12,4 L14,20 L16,2 L18,22 L20,12 L28,12 L36,12 L38,4 L40,20 L42,2 L44,22 L46,12 L56,12 L60,12"
              fill="none" stroke="var(--green)" strokeWidth="1.2" strokeLinecap="round"
              strokeDasharray="200" style={{ animation:"ecg 2.5s linear infinite" }}/>
          </svg>
          <div style={{ fontFamily:"var(--mono)", fontSize:9, color:"var(--red)", textAlign:"center" }}>
            {patient?.vitals_json?.hr || "96"} <span style={{ fontSize:7, color:"var(--text3)" }}>bpm</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   IMAGE ZOOM MODAL
═══════════════════════════════════════════════════════════════════════ */
function ImageZoomModal({ src, title, onClose }) {
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x:0, y:0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x:0, y:0 });

  useEffect(() => {
    const handleKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const handleWheel = (e) => {
    e.preventDefault();
    setZoom(z => Math.max(0.5, Math.min(4, z - e.deltaY * 0.001)));
  };

  return (
    <div className="image-modal-overlay" onClick={onClose}>
      <div className="image-modal-content" onClick={e => e.stopPropagation()}
        style={{ width:Math.min(800, window.innerWidth*0.9), display:"flex", flexDirection:"column" }}>
        {/* Header */}
        <div style={{ padding:"12px 18px", display:"flex", alignItems:"center", justifyContent:"space-between",
          borderBottom:"1px solid var(--border)", background:"var(--bg2)" }}>
          <span style={{ fontFamily:"var(--sans)", fontSize:13, color:"var(--text)", fontWeight:500 }}>{title}</span>
          <div style={{ display:"flex", gap:8, alignItems:"center" }}>
            <button className="btn btn-xs" onClick={() => setZoom(z => Math.min(4, z+0.25))}>+</button>
            <span style={{ fontFamily:"var(--mono)", fontSize:10, color:"var(--text3)" }}>{Math.round(zoom*100)}%</span>
            <button className="btn btn-xs" onClick={() => setZoom(z => Math.max(0.5, z-0.25))}>−</button>
            <button className="btn btn-xs" onClick={() => { setZoom(1); setPos({x:0,y:0}); }}>Reset</button>
            <button className="btn btn-xs" style={{ color:"var(--red)", borderColor:"var(--red)" }} onClick={onClose}>✕</button>
          </div>
        </div>
        {/* Image area */}
        <div style={{ flex:1, overflow:"hidden", position:"relative", minHeight:400, cursor:dragging?"grabbing":"zoom-in", background:"var(--bg)" }}
          onWheel={handleWheel}
          onMouseDown={e => { setDragging(true); setDragStart({ x:e.clientX-pos.x, y:e.clientY-pos.y }); }}
          onMouseMove={e => { if (dragging) setPos({ x:e.clientX-dragStart.x, y:e.clientY-dragStart.y }); }}
          onMouseUp={() => setDragging(false)}
          onMouseLeave={() => setDragging(false)}>
          <div style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center" }}>
            {src ? (
              <img src={src} alt={title} draggable={false}
                style={{ maxWidth:"100%", maxHeight:"100%", transform:`scale(${zoom}) translate(${pos.x/zoom}px, ${pos.y/zoom}px)`,
                  transition:dragging?"none":"transform 0.1s", userSelect:"none", borderRadius:4 }}/>
            ) : (
              <div style={{ textAlign:"center", color:"var(--text3)" }}> 
                <div style={{ fontSize:48, marginBottom:12 }}>🔬</div>
                <div style={{ fontFamily:"var(--sans)", fontSize:13 }}>No image available</div>
                <div style={{ fontFamily:"var(--mono)", fontSize:10, marginTop:6 }}>Upload via admin panel</div>
              </div>
            )}
          </div>
        </div>
        <div style={{ padding:"8px 18px", background:"var(--bg2)", borderTop:"1px solid var(--border)",
          fontFamily:"var(--mono)", fontSize:9, color:"var(--text3)", textAlign:"center" }}>
          Scroll to zoom · Drag to pan · ESC to close
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   INTERACTIVE BODY DIAGRAM — SVG with clickable hotspots
═══════════════════════════════════════════════════════════════════════ */
function BodyDiagram({ hotspots, onPartClick, activePart, findings }) {
  const [hovered, setHovered] = useState(null);

  const getHotspotColor = (partId) => {
    const finding = findings?.find(f => f.region === partId);
    if (finding?.positive) return "rgba(248,113,113,0.3)";
    if (finding?.negative) return "rgba(45,212,191,0.3)";
    return "rgba(59,158,255,0.15)";
  };

  const getHotspotBorder = (partId) => {
    const finding = findings?.find(f => f.region === partId);
    if (finding?.positive) return "var(--red)";
    if (finding?.negative) return "var(--green)";
    return "rgba(59,158,255,0.5)";
  };

  return (
    <div style={{ position:"relative", width:200, margin:"0 auto" }}>
      {/* Body SVG */}
      <svg viewBox="0 0 200 400" width="200" height="400" style={{ display:"block" }}>
        {/* Glow background */}
        <defs>
          <radialGradient id="bodyGlow" cx="50%" cy="40%" r="50%">
            <stop offset="0%" stopColor="rgba(59,158,255,0.05)"/>
            <stop offset="100%" stopColor="transparent"/>
          </radialGradient>
        </defs>
        <rect width="200" height="400" fill="url(#bodyGlow)" rx="20"/>

        {/* Head */}
        <ellipse cx="100" cy="50" rx="32" ry="38" fill="var(--bg4)" stroke="var(--border2)" strokeWidth="1.5"/>
        {/* Hair */}
        <path d="M68 42 Q70 16 100 14 Q130 16 132 42 Q125 22 100 20 Q75 22 68 42Z" fill="var(--surface)" opacity="0.7"/>
        {/* Eyes */}
        <ellipse cx="87" cy="46" rx="5" ry="4" fill="white" opacity="0.85"/>
        <ellipse cx="113" cy="46" rx="5" ry="4" fill="white" opacity="0.85"/>
        <circle cx="88" cy="47" r="2.5" fill="var(--bg)"/>
        <circle cx="114" cy="47" r="2.5" fill="var(--bg)"/>
        {/* Amber tint on sclera (jaundice) */}
        <ellipse cx="87" cy="46" rx="5" ry="4" fill="rgba(245,158,11,0.25)" opacity="0.8"/>
        <ellipse cx="113" cy="46" rx="5" ry="4" fill="rgba(245,158,11,0.25)" opacity="0.8"/>
        {/* Nose */}
        <path d="M97 56 Q100 62 103 56" fill="none" stroke="var(--text3)" strokeWidth="1.3" strokeLinecap="round"/>
        {/* Mouth */}
        <path d="M91 66 Q100 71 109 66" fill="none" stroke="var(--text3)" strokeWidth="1.3" strokeLinecap="round"/>
        {/* Ears */}
        <ellipse cx="68" cy="50" rx="6" ry="9" fill="var(--bg4)" stroke="var(--border2)" strokeWidth="1"/>
        <ellipse cx="132" cy="50" rx="6" ry="9" fill="var(--bg4)" stroke="var(--border2)" strokeWidth="1"/>
        {/* Neck */}
        <rect x="91" y="86" width="18" height="20" rx="5" fill="var(--bg4)" stroke="var(--border2)" strokeWidth="1"/>
        {/* Torso */}
        <path d="M60 106 Q56 108 54 130 L50 210 Q50 220 100 222 Q150 220 150 210 L146 130 Q144 108 140 106 Z"
          fill="var(--bg4)" stroke="var(--border2)" strokeWidth="1.5"/>
        {/* Collarbone */}
        <path d="M80 110 Q100 106 120 110" fill="none" stroke="var(--border2)" strokeWidth="1"/>
        {/* Arms */}
        <path d="M58 110 Q40 130 38 160 Q36 175 40 185" fill="none" stroke="var(--bg4)" strokeWidth="20" strokeLinecap="round"/>
        <path d="M58 110 Q40 130 38 160 Q36 175 40 185" fill="none" stroke="var(--border2)" strokeWidth="1.5" strokeLinecap="round"/>
        <path d="M142 110 Q160 130 162 160 Q164 175 160 185" fill="none" stroke="var(--bg4)" strokeWidth="20" strokeLinecap="round"/>
        <path d="M142 110 Q160 130 162 160 Q164 175 160 185" fill="none" stroke="var(--border2)" strokeWidth="1.5" strokeLinecap="round"/>
        {/* Hands */}
        <ellipse cx="40" cy="190" rx="10" ry="13" fill="var(--bg4)" stroke="var(--border2)" strokeWidth="1"/>
        <ellipse cx="160" cy="190" rx="10" ry="13" fill="var(--bg4)" stroke="var(--border2)" strokeWidth="1"/>
        {/* Legs */}
        <path d="M72 218 Q68 260 66 300 Q64 320 70 340 L82 340 Q86 320 86 300 L90 220Z" fill="var(--bg4)" stroke="var(--border2)" strokeWidth="1.2"/>
        <path d="M128 218 Q132 260 134 300 Q136 320 130 340 L118 340 Q114 320 114 300 L110 220Z" fill="var(--bg4)" stroke="var(--border2)" strokeWidth="1.2"/>
        {/* Feet (pitting edema tinge) */}
        <ellipse cx="76" cy="346" rx="14" ry="9" fill="rgba(59,158,255,0.15)" stroke="rgba(59,158,255,0.4)" strokeWidth="1"/>
        <ellipse cx="124" cy="346" rx="14" ry="9" fill="rgba(59,158,255,0.15)" stroke="rgba(59,158,255,0.4)" strokeWidth="1"/>
        {/* Abdomen distension hint */}
        <ellipse cx="100" cy="170" rx="42" ry="30" fill="rgba(245,158,11,0.05)" stroke="rgba(245,158,11,0.2)" strokeWidth="0.8" strokeDasharray="3,3"/>
        {/* Spider nevi dots on chest */}
        <circle cx="80" cy="128" r="1.5" fill="var(--red)" opacity="0.6"/>
        <circle cx="75" cy="135" r="1" fill="var(--red)" opacity="0.5"/>
        <circle cx="82" cy="132" r="1" fill="var(--red)" opacity="0.4"/>
        <circle cx="120" cy="128" r="1.5" fill="var(--red)" opacity="0.6"/>
        {/* Palmar erythema hint on hands */}
        <ellipse cx="40" cy="190" rx="8" ry="10" fill="rgba(248,113,113,0.2)" opacity="0.8"/>
        <ellipse cx="160" cy="190" rx="8" ry="10" fill="rgba(248,113,113,0.2)" opacity="0.8"/>
      </svg>

      {/* Clickable hotspots */}
      {hotspots.map(spot => (
        <div key={spot.id}
          className={`hotspot ${activePart === spot.id ? 'active' : ''}`}
          style={{
            left: spot.x - 14,
            top: spot.y - 14,
            background: activePart === spot.id ? "rgba(59,158,255,0.4)" : getHotspotColor(spot.id),
            borderColor: activePart === spot.id ? "var(--accent2)" : getHotspotBorder(spot.id),
          }}
          onClick={() => onPartClick(spot)}
          onMouseEnter={() => setHovered(spot.id)}
          onMouseLeave={() => setHovered(null)}
          title={spot.label}>
          <div style={{ width:6, height:6, borderRadius:"50%", background: activePart===spot.id ? "var(--accent)" : "rgba(255,255,255,0.5)" }}/>
        </div>
      ))}

      {/* Hover tooltip */}
      {hovered && (
        <div style={{ position:"absolute", left:"50%", transform:"translateX(-50%)", bottom:-32,
          background:"var(--surface2)", border:"1px solid var(--border2)", borderRadius:4,
          padding:"3px 10px", fontFamily:"var(--sans)", fontSize:10, color:"var(--text)", whiteSpace:"nowrap",
          pointerEvents:"none", zIndex:10 }}>
          {hotspots.find(s=>s.id===hovered)?.label}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   GENERAL PHYSICAL EXAMINATION (New design from client spec)
═══════════════════════════════════════════════════════════════════════ */
/* ═══════════════════════════════════════════════════════════════════════
   GeneralPhysicalExamPanel — PASTE THIS ENTIRE BLOCK INTO App.jsx
   Replaces the existing GeneralPhysicalExamPanel function.

   What changed vs your current code:
   ─────────────────────────────────────────────────────────────────────
   1. usePatientECG hook   → fetches from patient_ecg table (waveform_ii)
   2. ECGWaveform          → SVG renderer with draw-on animation + glow
   3. ECGFullscreenModal   → dark oscilloscope full-screen on click
   4. ECGPanel             → embedded in step "04 — ECG" of GPE flow
   5. GeneralPhysicalExamPanel → 4-step flow (vitals/body/assess/ecg)

   Also replaces VitalsPopup entirely:
   6. VitalsPopup          → 2 tabs only: VITALS + ECG
                             ECG tab reads from patient_ecg (real waveform)
                             Click waveform → full-screen modal
═══════════════════════════════════════════════════════════════════════ */

/* ─────────────────────────────────────────────────────────────────────
   usePatientECG
   Fetches ONE row from patient_ecg for this patient.
   waveform_ii is a JSON array of floats (3600 samples, normalised −1…+1).
   Falls back gracefully: error state shown rather than crashing.
───────────────────────────────────────────────────────────────────── */


/* ═══════════════════════════════════════════════════════════════════════
   GeneralPhysicalExamPanel
   4-step flow: Vitals → Body → Assessment → ECG
   Identical to your existing code except:
   · Step 4 "04 — ECG" added, wired to ECGPanel above
   · Tab bar shows a live green dot on the ECG tab
   · "Assessment →" button now goes to ECG step
═══════════════════════════════════════════════════════════════════════ */
function GeneralPhysicalExamPanel({ patient, findings: rawFindings, assets }) {
  const [step,              setStep]              = useState("vitals");
  const [activeSpot,        setActiveSpot]        = useState(null);
  const [modalImg,          setModalImg]          = useState(null);
  const [studentAssessment, setStudentAssessment] = useState({});

  const vitals = patient?.vitals_json || {};

  const hotspots = [
    { id:"eyes",    label:"Eyes / Sclera",      x:100, y:48  },
    { id:"oral",    label:"Oral Cavity",         x:100, y:68  },
    { id:"hands",   label:"Nails & Hands",       x:40,  y:192 },
    { id:"hands2",  label:"Nails & Hands (R)",   x:160, y:192 },
    { id:"chest",   label:"Chest / Spider Nevi", x:80,  y:128 },
    { id:"legs",    label:"Legs / Pedal Edema",  x:76,  y:350 },
    { id:"abdomen", label:"Abdomen",             x:100, y:168 },
  ];

  const getAssetUrl = (partId) => {
    const a = assets?.find(a => {
      const kw = partId.replace(/\d/g, "");
      return a.label?.toLowerCase().includes(kw) || a.asset_type?.toLowerCase().includes(kw);
    });
    if (!a) return null;
    const { data } = supabase.storage.from("patient-assets").getPublicUrl(a.storage_path);
    return data?.publicUrl;
  };

  const handleSpotClick = (spot) => {
    setActiveSpot(spot.id);
    setModalImg({ url: getAssetUrl(spot.id), title: spot.label });
  };

  const bmi = vitals.weight && patient?.height
    ? (vitals.weight / ((patient.height / 100) ** 2)).toFixed(1) : null;
  const bmiCategory = bmi
    ? (bmi < 18.5 ? "Underweight" : bmi < 23 ? "Normal" : bmi < 27.5 ? "Overweight" : "Obese")
    : null;

  const vitalRows = [
    { label:"Heart Rate",     value: vitals.hr    ? `${vitals.hr}`    : "96",   unit:"bpm",  accent:"var(--red)"    },
    { label:"Blood Pressure", value: vitals.bp    || "100/60",                   unit:"mmHg", accent:"var(--accent)"  },
    { label:"Resp Rate",      value: vitals.rr    ? `${vitals.rr}`    : "22",   unit:"/min", accent:"var(--green)"   },
    { label:"Temperature",    value: vitals.temp  ? `${vitals.temp}`  : "Afeb", unit:"°C",   accent:"var(--amber)"   },
    { label:"SpO₂",           value: vitals.spo2  ? `${vitals.spo2}`  : "98",   unit:"%",    accent:"var(--green)"   },
    { label:"Weight",         value: vitals.weight? `${vitals.weight}`: "—",    unit:"kg",   accent:"var(--text3)"   },
  ];

  const assessmentItems = [
    { id:"pallor",      label:"Pallor",          hint:"Check conjunctiva"              },
    { id:"icterus",     label:"Icterus",         hint:"Examine sclera for yellow tinge"},
    { id:"cyanosis",    label:"Cyanosis",        hint:"Check lips and fingernails"     },
    { id:"clubbing",    label:"Clubbing",        hint:"Schamroth's window test"        },
    { id:"lymph",       label:"Lymphadenopathy", hint:"Palpate neck, axilla"          },
    { id:"edema",       label:"Pedal Edema",     hint:"Press over ankle — pitting?"   },
    { id:"pallor_skin", label:"Skin Jaundice",   hint:"Examine exposed skin tone"     },
  ];

  const steps      = ["vitals", "body", "assess"];
  const stepLabels = ["01 — Vitals", "02 — Body Exam", "03 — Assessment"];

  return (
    <div style={{ padding: "100px 50px", marginLeft: "100px", marginRight: "30px" }}>
      <PanelHeading
        index="01 — 03"
        title="General Physical"
        subtitle="Systematic head-to-toe assessment — vitals, body examination, mark your findings, then review the ECG."
        accent="var(--accent)"
      />

      {/* ── Tab bar ── */}
      <div style={{
        display: "flex", gap: 0, marginBottom: 36,
        borderBottom: "1px solid var(--border)",
      }}>
        {steps.map((s, i) => (
          <motion.button
            key={s}
            onClick={() => setStep(s)}
            whileHover={{ color: "var(--text)" }}
            style={{
              padding: "10px 20px", border: "none", background: "transparent",
              fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.1em",
              textTransform: "uppercase", cursor: "pointer",
              color: step === s ? "var(--text)" : "var(--text3)",
              borderBottom: `2px solid ${step === s ? (s === "ecg" ? "#4ade80" : "var(--accent)") : "transparent"}`,
              marginBottom: -1, transition: "all 0.2s",
            }}
          >
            {stepLabels[i]}
            {s === "ecg" && (
              <span style={{
                display: "inline-block", width: 5, height: 5, borderRadius: "50%",
                background: "#4ade80", marginLeft: 6, verticalAlign: "middle",
                boxShadow: "0 0 6px #4ade80",
                animation: "pulse 2.2s ease-in-out infinite",
              }}/>
            )}
          </motion.button>
        ))}
      </div>

      <AnimatePresence mode="wait">

        {/* ── VITALS ── */}
        {step === "vitals" && (
          <motion.div key="vitals"
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.4, ease: EASE_EXPO }}>

            <div style={{
              padding: "20px 24px", marginBottom: 32,
              background: "var(--bg2)", borderLeft: "3px solid var(--accent)",
            }}>
              <div style={{
                fontFamily: "var(--mono)", fontSize: 9, color: "var(--accent)",
                letterSpacing: "0.14em", textTransform: "uppercase", marginBottom: 8,
              }}>Patient Status</div>
              <p style={{
                fontFamily: "var(--sans)", fontSize: 13.5,
                color: "var(--text)", lineHeight: 1.75, fontWeight: 300, margin: 0,
              }}>
                Conscious, cooperative, oriented to time, place and person.
                Moderately built, poorly nourished. Mild respiratory distress
                due to abdominal distension noted.
              </p>
            </div>

            <MarqueeStrip
              items={["Pulse", "Blood Pressure", "SpO₂", "Temperature", "Resp Rate", "Weight", "BMI", "JVP", "Pain Score"]}
              accent="var(--accent)"
            />

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 32 }}>
              {vitalRows.map((v, i) => (
                <MetricChip key={v.label} label={v.label} value={`${v.value} ${v.unit}`} accent={v.accent} delay={i * 0.06}/>
              ))}
            </div>

            {bmi && (
              <motion.div
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35, duration: 0.45, ease: EASE_EXPO }} 
                style={{
                  display: "flex", alignItems: "center", gap: 16,
                  padding: "16px 20px", marginBottom: 28,
                  border: "1px solid var(--border2)", borderRadius: 10,
                  background: "rgba(255,255,255,0.6)",
                }}
              >
                <div>
                  <div style={{
                    fontFamily: "var(--mono)", fontSize: 9, color: "var(--text3)",
                    letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 4,
                  }}>Body Mass Index — WHO (SE Asia)</div>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                    <span style={{
                      fontFamily: "var(--display)", fontWeight: 800, fontSize: 36,
                      letterSpacing: "-0.03em",
                      color: bmi < 18.5 ? "var(--amber)" : bmi < 23 ? "var(--green)" : "var(--red)",
                    }}>{bmi}</span>
                    <span style={{ fontFamily: "var(--sans)", fontSize: 13, color: "var(--text3)", fontWeight: 300 }}>
                      {bmiCategory}
                    </span>
                  </div>
                </div>
                <div style={{ marginLeft: "auto", fontFamily: "var(--mono)", fontSize: 11, color: "var(--text3)" }}>
                  W(kg) / H²(m)
                </div>
              </motion.div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <motion.button className="btn btn-primary" onClick={() => setStep("body")}
                whileHover={{ scale: 1.015, boxShadow: "0 8px 24px rgba(37,99,235,0.35)" }}
                whileTap={{ scale: 0.975 }}
                style={{ padding: "12px 28px", borderRadius: 8, fontFamily: "var(--mono)", fontSize: 11, letterSpacing: "0.08em" }}>
                Body Examination →
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* ── BODY ── */}
        {step === "body" && (
          <motion.div key="body"
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.4, ease: EASE_EXPO }}>

            <div style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 32, alignItems: "start" }}>
              <div>
                <div style={{
                  fontFamily: "var(--mono)", fontSize: 9, color: "var(--text3)",
                  letterSpacing: "0.14em", textTransform: "uppercase", marginBottom: 14,
                }}>Click to examine</div>
                <BodyDiagram hotspots={hotspots} onPartClick={handleSpotClick} activePart={activeSpot} findings={[]}/>
                <div style={{
                  marginTop: 12, fontFamily: "var(--sans)", fontSize: 11,
                  color: "var(--text3)", lineHeight: 1.7, fontWeight: 300,
                }}>Tap any highlighted region. Clinical images open in the viewer.</div>
              </div>

              <div>
                <AnimatePresence mode="wait">
                  {activeSpot ? (
                    <motion.div key={activeSpot}
                      initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35, ease: EASE_EXPO }}>

                      <div style={{
                        fontFamily: "var(--mono)", fontSize: 9, color: "var(--accent)",
                        letterSpacing: "0.14em", textTransform: "uppercase", marginBottom: 12,
                      }}>Examining — {hotspots.find(h => h.id === activeSpot)?.label}</div>

                      {modalImg && (
                        <div style={{ position: "relative", marginBottom: 16 }}>
                          {modalImg.url ? (
                            <img src={modalImg.url} alt={modalImg.title}
                              style={{ width: "100%", borderRadius: 8, maxHeight: 220, objectFit: "contain", background: "var(--bg2)", cursor: "zoom-in", border: "1px solid var(--border2)" }}
                              onClick={() => setModalImg(m => ({ ...m, show: true }))}/>
                          ) : (
                            <div style={{ height: 140, background: "var(--bg2)", borderRadius: 8, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", border: "1px dashed var(--border2)" }}>
                              <div style={{ fontSize: 28, marginBottom: 6 }}>📷</div>
                              <div style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--text3)" }}>No image uploaded</div>
                            </div>
                          )}
                          {modalImg.url && (
                            <button className="btn btn-xs btn-primary" style={{ position: "absolute", bottom: 10, right: 10 }}
                              onClick={() => setModalImg(m => ({ ...m, show: true }))}>
                              🔍 Zoom
                            </button>
                          )}
                        </div>
                      )}

                      <p style={{ fontFamily: "var(--sans)", fontSize: 13, color: "var(--text2)", lineHeight: 1.8, fontWeight: 300 }}>
                        {activeSpot === "eyes"    && "Examine conjunctiva for pallor. Check sclera for icterus. Note any periorbital puffiness."}
                        {activeSpot === "oral"    && "Inspect oral mucosa, tongue, teeth. Check for fetor hepaticus. Assess mucous membrane hydration."}
                        {(activeSpot === "hands" || activeSpot === "hands2") && "Schamroth's window test for clubbing. Check leukonychia. Inspect for palmar erythema. Assess for asterixis."}
                        {activeSpot === "chest"   && "Inspect for spider nevi on upper chest and face. Check for gynecomastia. Look for dilated veins."}
                        {activeSpot === "legs"    && "Press over pre-tibial area and ankle. Pitting indicates positive pedal edema. Assess extent and grade."}
                        {activeSpot === "abdomen" && "Inspect for distension, everted umbilicus, caput medusae, visible pulsations."}
                      </p>
                    </motion.div>
                  ) : (
                    <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      style={{ padding: "60px 40px", textAlign: "center", border: "1px dashed var(--border)", borderRadius: 12, color: "var(--text3)" }}>
                      <div style={{ fontSize: 32, marginBottom: 12 }}>👆</div>
                      <div style={{ fontFamily: "var(--display)", fontWeight: 700, fontSize: 18, color: "var(--text2)", letterSpacing: "-0.01em", marginBottom: 6 }}>
                        Select a region
                      </div>
                      <div style={{ fontFamily: "var(--sans)", fontSize: 12, fontWeight: 300 }}>
                        Click any highlighted body part to examine
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
                  <button className="btn" onClick={() => setStep("vitals")}
                    style={{ fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.06em" }}>← Vitals</button>
                  <motion.button className="btn btn-primary" onClick={() => setStep("assess")}
                    whileHover={{ scale: 1.015 }} whileTap={{ scale: 0.975 }}
                    style={{ fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.08em" }}>
                    Assessment →
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ── ASSESSMENT ── */}
        {step === "assess" && (
          <motion.div key="assess"
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.4, ease: EASE_EXPO }}>

            <div style={{ fontFamily: "var(--display)", fontWeight: 800, fontSize: 13, letterSpacing: "0.1em", color: "var(--text3)", textTransform: "uppercase", marginBottom: 4 }}>
              Mark your findings
            </div>
            <p style={{ fontFamily: "var(--sans)", fontSize: 12.5, color: "var(--text3)", fontWeight: 300, marginBottom: 24, lineHeight: 1.6 }}>
              Based on your examination, record each finding as positive or negative.
            </p>

            <div style={{ marginBottom: 28 }}>
              {assessmentItems.map((item, i) => (
                <FindingRow
                  key={item.id}
                  label={item.label} hint={item.hint} delay={i * 0.05}
                  positive={studentAssessment[item.id] === true}
                  negative={studentAssessment[item.id] === false}
                  onPositive={() => setStudentAssessment(p => ({ ...p, [item.id]: p[item.id] === true  ? null : true  }))}
                  onNegative={() => setStudentAssessment(p => ({ ...p, [item.id]: p[item.id] === false ? null : false }))}
                />
              ))}
            </div>

            <AnimatePresence>
              {Object.keys(studentAssessment).length > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.35, ease: EASE_EXPO }}
                  style={{ overflow: "hidden", padding: "16px 20px", borderTop: "2px solid var(--accent)", background: "var(--bg2)", marginBottom: 16 }}
                >
                  <div style={{ fontFamily: "var(--mono)", fontSize: 9, color: "var(--accent)", letterSpacing: "0.14em", textTransform: "uppercase", marginBottom: 10 }}>
                    Your GPE Summary
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {Object.entries(studentAssessment)
                      .filter(([, v]) => v !== null)
                      .map(([k, v]) => (
                        <span key={k} className="tag" style={{
                          borderColor: v ? "var(--red)" : "var(--green)",
                          color:       v ? "var(--red)" : "var(--green)",
                        }}>
                          {assessmentItems.find(i => i.id === k)?.label}: {v ? "+ve" : "−ve"}
                        </span>
                      ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div style={{ display: "flex", gap: 10, justifyContent: "space-between" }}>
              <button className="btn" onClick={() => setStep("body")}
                style={{ fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.06em" }}>← Body Exam</button>
              <motion.button className="btn btn-primary" onClick={() => setStep("ecg")}
                whileHover={{ scale: 1.015 }} whileTap={{ scale: 0.975 }}
                style={{ fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.08em", background: "#16a34a", borderColor: "#16a34a" }}>
                ECG →
                <span style={{ display: "inline-block", width: 5, height: 5, borderRadius: "50%", background: "#4ade80", marginLeft: 8, verticalAlign: "middle", boxShadow: "0 0 6px #4ade80" }}/>
              </motion.button>
            </div>
          </motion.div>
        )}

       
      </AnimatePresence>

      {modalImg?.show && (
        <ImageZoomModal src={modalImg.url} title={modalImg.title} onClose={() => setModalImg(m => ({ ...m, show: false }))}/>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   VitalsPopup — FULL REPLACEMENT
   2 tabs only: VITALS + ECG
   ─────────────────────────────────────────────────────────────────────
   ECG tab now reads from patient_ecg (real waveform) not patient_assets.
   Compact inline waveform + click → ECGFullscreenModal.
═══════════════════════════════════════════════════════════════════════ */
function VitalsPopup({ patient, findings, assets, onClose, anchorRef }) {
  const [activeTab,   setActiveTab]   = useState("vitals");
  const [fullscreen,  setFullscreen]  = useState(false);
  const popupRef = useRef(null);

  /* usePatientECG — shared hook, fetches from patient_ecg table */
  const { ecg, loading: ecgLoading } = usePatientECG(patient?.id);

  /* Close on outside click */
  useEffect(() => {
    function handler(e) {
      if (popupRef.current && !popupRef.current.contains(e.target) &&
          anchorRef?.current && !anchorRef.current.contains(e.target)) {
        onClose();
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose, anchorRef]);

  const vitals    = patient?.vitals_json || {};
  const ecgSamples = ecg?.waveform_ii || [];
  const ecgRhythm  = (ecg?.rhythm_type || "").replace(/_/g, " ").toUpperCase() || "NORMAL SINUS";
  const isMITBIH   = ecg?.source === "mitbih";

  /* Only 2 tabs */
  const TABS = [
    { id: "vitals", label: "Vitals" },
    { id: "ecg",    label: "ECG"    },
  ];

  return (
    <>
      <div
        ref={popupRef}
        className="apple-popup popup-entering"
        style={{ top: 58, right: 12, width: 356 }}
      >
        {/* ── Tab bar ── */}
        <div style={{
          display: "flex", padding: "10px 10px 0",
          borderBottom: "1px solid var(--bone-5)", gap: 2,
        }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              style={{
                flex: 1, padding: "7px 4px",
                border: "none", borderRadius: "8px 8px 0 0",
                background: activeTab === t.id ? "var(--ground-4)" : "transparent",
                fontFamily: "var(--mono)", fontSize: 9, letterSpacing: "0.08em",
                textTransform: "uppercase", cursor: "pointer",
                color: activeTab === t.id ? "var(--text)" : "var(--text3)",
                fontWeight: activeTab === t.id ? 600 : 400,
                transition: "all 0.15s",
                boxShadow: activeTab === t.id ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
              }}
            >
              {t.label}
              {/* Live dot on ECG tab */}
              {t.id === "ecg" && (
                <span style={{
                  display: "inline-block", width: 5, height: 5, borderRadius: "50%",
                  background: "#4ade80", marginLeft: 5, verticalAlign: "middle",
                  boxShadow: "0 0 5px #4ade80",
                  animation: "pulse 2.2s ease-in-out infinite",
                }}/>
              )}
            </button>
          ))}
        </div>

        {/* ── Content ── */}
        <div className="popup-scroll" style={{ maxHeight: 500, overflowY: "auto", padding: "14px 14px 16px" }}>

          {/* ═══ VITALS TAB ═══════════════════════════════════════════ */}
          {activeTab === "vitals" && (
            <div>
              {/* 2-column metric grid */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 14 }}>
                {[
                  { label: "Heart Rate",   value: vitals.hr    ? `${vitals.hr}`    : "96",    unit: "bpm",  color: "var(--blood)"  },
                  { label: "Blood Press",  value: vitals.bp    || "100/70",                    unit: "",     color: "var(--bone-2)" },
                  { label: "Resp Rate",    value: vitals.rr    ? `${vitals.rr}`    : "22",    unit: "/min", color: "var(--vital)"  },
                  { label: "Temperature",  value: vitals.temp  ? `${vitals.temp}`  : "37.2",  unit: "°C",   color: "var(--amber)"  },
                  { label: "SpO₂",         value: vitals.spo2  ? `${vitals.spo2}`  : "97",    unit: "%",    color: "var(--vital)"  },
                  { label: "Weight",       value: vitals.weight? `${vitals.weight}`: "—",     unit: "kg",   color: "var(--text3)"  },
                ].map(v => (
                  <div key={v.label} style={{
                    padding: "11px 13px", borderRadius: 12,
                    background: "var(--ground-3)",
                    border: "1px solid rgba(0,0,0,0.07)",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                  }}>
                    <div style={{ fontFamily: "var(--mono)", fontSize: 8, color: "var(--text3)", letterSpacing: "0.1em", marginBottom: 4 }}>
                      {v.label.toUpperCase()}
                    </div>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 3 }}>
                      <span style={{ fontFamily: "var(--sans)", fontSize: 20, fontWeight: 600, color: v.color, letterSpacing: "-0.02em", lineHeight: 1 }}>
                        {v.value}
                      </span>
                      {v.unit && (
                        <span style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--text3)" }}>{v.unit}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* ── Mini ECG strip inside Vitals tab ─────────────────
                  Shows the REAL waveform from patient_ecg if available,
                  otherwise falls back to the static animated SVG path.
              ──────────────────────────────────────────────────────── */}
              <div style={{
                padding: "12px 14px", borderRadius: 12,
                background: ecgSamples.length ? "#050d07" : "var(--ground-4)",
                border: `1px solid ${ecgSamples.length ? "rgba(74,222,128,0.14)" : "var(--bone-5)"}`,
                cursor: ecgSamples.length ? "pointer" : "default",
                transition: "border-color 0.18s",
              }}
                onClick={() => ecgSamples.length && setFullscreen(true)}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <div style={{
                      width: 5, height: 5, borderRadius: "50%",
                      background: "#4ade80",
                      boxShadow: ecgSamples.length ? "0 0 8px #4ade80" : "none",
                      animation: "pulse 2.5s ease-in-out infinite",
                    }}/>
                    <span style={{ fontFamily: "var(--mono)", fontSize: 8, color: ecgSamples.length ? "rgba(74,222,128,0.65)" : "var(--text3)", letterSpacing: "0.1em" }}>
                      RHYTHM STRIP
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                    <span style={{ fontFamily: "var(--mono)", fontSize: 8, color: ecgSamples.length ? "rgba(74,222,128,0.5)" : "var(--vital)" }}>
                      {ecgLoading ? "LOADING…" : ecgSamples.length ? ecgRhythm : "NORMAL SINUS"}
                    </span>
                  </div>
                </div>

                {/* Real waveform if available, static path otherwise */}
                {ecgSamples.length > 0 ? (
                  <div style={{ height: 36 }}>
                    <ECGWaveform samples={ecgSamples} width={300} height={36} color="#4ade80" animated={false}/>
                  </div>
                ) : (
                  <svg viewBox="0 0 300 48" width="100%" height="36">
                    <rect width="300" height="48" fill="rgba(26,122,58,0.04)" rx="6"/>
                    {[12,24,36].map(y => <line key={y} x1="0" y1={y} x2="300" y2={y} stroke="rgba(26,122,58,0.12)" strokeWidth="0.5"/>)}
                    {[60,120,180,240].map(x => <line key={x} x1={x} y1="0" x2={x} y2="48" stroke="rgba(26,122,58,0.12)" strokeWidth="0.5"/>)}
                    <path
                      d="M0,24 L22,24 L26,24 L29,8 L32,40 L35,2 L38,46 L41,24 L65,24 L105,24 L109,8 L112,40 L115,2 L118,46 L121,24 L145,24 L185,24 L189,8 L192,40 L195,2 L198,46 L201,24 L225,24 L265,24 L269,8 L272,40 L275,2 L278,46 L281,24 L300,24"
                      fill="none" stroke="var(--vital)" strokeWidth="1.4" strokeLinecap="round"
                      strokeDasharray="600" className="ecg-line"
                      style={{ filter: "drop-shadow(0 0 4px var(--vital-glow))" }}
                    />
                  </svg>
                )}

                {ecgSamples.length > 0 && (
                  <div style={{ fontFamily: "var(--mono)", fontSize: 8, color: "rgba(74,222,128,0.25)", marginTop: 6, textAlign: "right" }}>
                    tap for full-screen
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ═══ ECG TAB ═══════════════════════════════════════════════
              Full waveform strip from patient_ecg table.
              Source badge + metadata + click → full-screen.
          ══════════════════════════════════════════════════════════════ */}
          {activeTab === "ecg" && (
            <div>
              {ecgLoading && (
                <div style={{ padding: "36px 0", textAlign: "center", fontFamily: "var(--mono)", fontSize: 10, color: "var(--text3)" }}>
                  <div style={{
                    width: 22, height: 22, margin: "0 auto 12px",
                    border: "2px solid rgba(74,222,128,0.2)",
                    borderTop: "2px solid #4ade80",
                    borderRadius: "50%", animation: "spin 0.8s linear infinite",
                  }}/>
                  FETCHING ECG…
                </div>
              )}

              {!ecgLoading && !ecg && (
                <div style={{ padding: "28px 0", textAlign: "center" }}>
                  <div style={{ fontSize: 26, marginBottom: 8 }}>📊</div>
                  <div style={{ fontFamily: "var(--sans)", fontSize: 12, color: "var(--text3)", fontStyle: "italic" }}>
                    No ECG data for this patient
                  </div>
                </div>
              )}

              {!ecgLoading && ecg && (
                <>
                  {/* Source + rhythm badges */}
                  <div style={{ display: "flex", gap: 6, marginBottom: 12, flexWrap: "wrap" }}>
                    <span style={{
                      fontFamily: "var(--mono)", fontSize: 8, padding: "4px 10px", borderRadius: 5,
                      background: isMITBIH ? "rgba(74,222,128,0.09)" : "rgba(251,191,36,0.09)",
                      color:       isMITBIH ? "#4ade80"              : "#fbbf24",
                      border: `1px solid ${isMITBIH ? "rgba(74,222,128,0.2)" : "rgba(251,191,36,0.2)"}`,
                      letterSpacing: "0.07em",
                    }}>
                      {isMITBIH ? `MIT-BIH · REC ${ecg.record_name}` : "SYNTHETIC · McSharry ODE"}
                    </span>
                    <span style={{
                      fontFamily: "var(--mono)", fontSize: 8, padding: "4px 10px", borderRadius: 5,
                      background: "var(--ground-4)", color: "var(--text3)", border: "1px solid var(--bone-5)",
                      letterSpacing: "0.07em",
                    }}>
                      {ecgRhythm}
                    </span>
                  </div>

                  {/* Clickable waveform strip */}
                  <motion.div
                    whileHover={{ borderColor: "rgba(74,222,128,0.28)" }}
                    whileTap={{ scale: 0.996 }}
                    onClick={() => setFullscreen(true)}
                    style={{
                      background: "#050d07",
                      border: "1px solid rgba(74,222,128,0.13)",
                      borderRadius: 10,
                      padding: "12px 12px 8px",
                      cursor: "pointer",
                      transition: "border-color 0.18s",
                      position: "relative", overflow: "hidden",
                    }}
                  >
                    {/* scanline */}
                    <div style={{
                      position: "absolute", inset: 0, pointerEvents: "none",
                      background: "repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,0,0,0.04) 2px,rgba(0,0,0,0.04) 4px)",
                    }}/>
                    {/* strip header */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, position: "relative" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#4ade80", boxShadow: "0 0 7px #4ade80", animation: "pulse 2.2s ease-in-out infinite" }}/>
                        <span style={{ fontFamily: "var(--mono)", fontSize: 8, color: "rgba(74,222,128,0.6)", letterSpacing: "0.1em" }}>
                          LEAD II
                        </span>
                      </div>
                      <span style={{ fontFamily: "var(--mono)", fontSize: 7, color: "rgba(74,222,128,0.28)" }}>🔍 full-screen</span>
                    </div>
                    {/* waveform */}
                    <div style={{ height: 72, position: "relative" }}>
                      <ECGWaveform samples={ecgSamples} width={300} height={72} color="#4ade80" animated/>
                    </div>
                    {/* time axis */}
                    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4, position: "relative" }}>
                      {["0", "2.5s", "5s", "7.5s", "10s"].map(t => (
                        <div key={t} style={{ fontFamily: "var(--mono)", fontSize: 7, color: "rgba(74,222,128,0.18)" }}>{t}</div>
                      ))}
                    </div>
                  </motion.div>

                  {/* Metadata footer */}
                  <div style={{ display: "flex", gap: 16, marginTop: 10, flexWrap: "wrap" }}>
                    {[
                      { l: "SAMPLE RATE", v: `${ecg.sample_rate || 360} Hz` },
                      { l: "DURATION",    v: `${ecg.duration_s  || 10}s`    },
                      { l: "SPEED",       v: "25 mm/s"                       },
                    ].map(({ l, v }) => (
                      <div key={l} style={{ fontFamily: "var(--mono)", fontSize: 8, color: "var(--text3)" }}>
                        {l}: <span style={{ color: "var(--text2)" }}>{v}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

        </div>
      </div>

      {/* Full-screen ECG modal — shared between both tabs */}
      <AnimatePresence>
        {fullscreen && ecg && (
          <ECGFullscreenModal ecg={ecg} onClose={() => setFullscreen(false)}/>
        )}
      </AnimatePresence>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   HEAD-TO-TOE PANEL — Interactive body with zoomable images
═══════════════════════════════════════════════════════════════════════ */

function HeadToToePanel({ assets, notes, setNotes }) {
  return (
    <div className="fade-up" style={{ padding: "100px 50px", marginLeft: "100px", marginRight: "30px" }}>
      <PanelHeading
        index="02 — 10"
        title="Head-to-Toe"
        subtitle="Rotate the patient, click any area to magnify it, and record your findings in the notebook."
        accent="var(--accent)"
      />
      <HeadToToeViewer assets={assets} supabase={supabase} notes={notes} setNotes={setNotes} />
    </div>
  );
}


// function HeadToToePanel({ assets, findings: rawFindings }) {
//   const [activePart, setActivePart] = useState(null);
//   const [modalImg, setModalImg] = useState(null);
//   const [studentLabels, setStudentLabels] = useState({});
//   const [labelInput, setLabelInput] = useState("");

//   const regions = [
//     { id:"head",     label:"Head / Face",       x:100, y:48,  desc:"" },
//     { id:"eyes",     label:"Eyes",              x:100, y:42,  desc:"" },
//     { id:"oral",     label:"Oral Cavity",       x:100, y:68,  desc:"" },
//     { id:"neck",     label:"Neck / JVP",        x:100, y:96,  desc:"" },
//     { id:"chest",    label:"Chest / Spider Nevi",x:80, y:128, desc:"" },
//     { id:"hands_l",  label:"Left Hand / Nails", x:40,  y:192, desc:"" },
//     { id:"hands_r",  label:"Right Hand / Nails",x:160, y:192, desc:"" },
//     { id:"abdomen",  label:"Abdomen",           x:100, y:168, desc:"" },
//     { id:"legs_l",   label:"Left Leg",          x:76,  y:310, desc:"" },
//     { id:"legs_r",   label:"Right Leg",         x:124, y:310, desc:"" },
//   ];

//   const getAssetForRegion = (regionId) => {
//     const keywords = { eyes:["eye","icterus","conjunctiva"], oral:["oral","mouth"], hands_l:["hand","nail","leukonychia","clubbing","palmar"], hands_r:["hand","nail","leukonychia","clubbing","palmar"],
//       chest:["chest","spider","nevi"], abdomen:["abdomen","distension"], legs_l:["leg","edema","pedal"], legs_r:["leg","edema","pedal"], head:["face","head"], neck:["neck","jvp"] };
//     const kws = keywords[regionId] || [regionId];
//     return assets?.find(a => kws.some(kw => a.label?.toLowerCase().includes(kw) || a.asset_type?.toLowerCase().includes(kw)));
//   };

//   const handlePartClick = (region) => {
//     setActivePart(region.id);
//     const asset = getAssetForRegion(region.id);
//     if (asset) {
//       // const { data } = supabase.storage.from("patient-assets").getPublicUrl(asset.storage_path);
//       // setModalImg({ url: data?.publicUrl, title: region.label, show:false });
//       // storage_path is now the public folder path e.g. /patients/id_name/head_to_toe/slot.png
// const resolvedUrl = asset.storage_path.startsWith("/patients/")
//   ? (() => { const { data } = supabase.storage.from("public").getPublicUrl(asset.storage_path.replace(/^\//, "")); return data?.publicUrl || asset.storage_path; })()
//   : (() => { const { data } = supabase.storage.from("patient-assets").getPublicUrl(asset.storage_path); return data?.publicUrl; })();
// setModalImg({ url: resolvedUrl, title: region.label, show: false });
//     } else {
//       setModalImg({ url: null, title: region.label, show:false });
//     }
//   };

//   const activeRegion = regions.find(r => r.id === activePart);

//   const addLabel = () => {
//     if (!labelInput.trim() || !activePart) return;
//     setStudentLabels(p => ({ ...p, [activePart]: [...(p[activePart]||[]), labelInput.trim()] }));
//     setLabelInput("");
//   };

//   return (
//    <div className="fade-up" style={{ padding: "100px 50px", marginLeft: "100px", marginRight: "30px" }}>
//     <PanelHeading
//   index="02 — 10"
//   title="Head-to-Toe"
//   subtitle="Click each body region to examine. View clinical images and label your findings."
//   accent="var(--accent)"
// />
//       {/* <div style={{ marginBottom:16 }}>
//         <div style={{ fontFamily:"var(--sans)", fontSize:18, fontWeight:600, color:"var(--text)", marginBottom:3 }}>Head-to-Toe Examination</div>
//         <div style={{ fontFamily:"var(--sans)", fontSize:12, color:"var(--text3)" }}>Click body regions to examine. View and label clinical findings.</div>
//       </div> */}

//       <div style={{ display:"grid", gridTemplateColumns:"220px 1fr", gap:24, alignItems:"start" }}>
//         <div>
//           <Body3DViewer onRegionClick={handlePartClick} height={480} />
//           <div style={{ position: "relative", width: 200, margin: "0 auto" }}>
//   {/* Patient photo — full body — from uploaded patient_photo asset */}
//   {(() => {
//     const photoAsset = assets?.find(a => a.asset_type === "patient_photo");
//     const photoUrl = photoAsset
//       ? (() => { const { data } = supabase.storage.from("public").getPublicUrl(photoAsset.storage_path.replace(/^\//, "")); return data?.publicUrl || photoAsset.storage_path; })()
//       : null;
//     return photoUrl ? (
//       <img
//         src={photoUrl}
//         alt="Patient"
//         style={{
//           width: 200, height: 400,
//           objectFit: "cover", objectPosition: "top center",
//           borderRadius: 12,
//           border: "1px solid var(--border2)",
//           display: "block",
//         }}
//       />
//     ) : (
//       /* fallback SVG if no photo uploaded yet */
//       <svg viewBox="0 0 200 400" width="200" height="400" style={{ display: "block", opacity: 0.5 }}>
//         <ellipse cx="100" cy="50" rx="32" ry="38" fill="var(--bg3)" stroke="var(--border2)" strokeWidth="1.5"/>
//         <path d="M60 106 Q56 108 54 130 L50 210 Q50 220 100 222 Q150 220 150 210 L146 130 Q144 108 140 106 Z" fill="var(--bg3)" stroke="var(--border2)" strokeWidth="1.5"/>
//         <path d="M72 218 Q68 280 70 340 L82 340 L90 220Z" fill="var(--bg3)" stroke="var(--border2)" strokeWidth="1.2"/>
//         <path d="M128 218 Q132 280 130 340 L118 340 L110 220Z" fill="var(--bg3)" stroke="var(--border2)" strokeWidth="1.2"/>
//       </svg>
//     );
//   })()}

//   {/* Hotspot overlays — same positions as before */}
//   {regions.map(spot => (
//     <div
//       key={spot.id}
//       className={`hotspot ${activePart === spot.id ? "active" : ""}`}
//       style={{
//         left: spot.x - 12,
//         top: spot.y - 12,
//         width: 24, height: 24,
//         background: activePart === spot.id
//           ? "rgba(0,0,0,0.75)"
//           : "rgba(255,255,255,0.35)",
//         borderColor: activePart === spot.id
//           ? "var(--text)"
//           : "rgba(255,255,255,0.8)",
//         backdropFilter: "blur(4px)",
//         boxShadow: activePart === spot.id
//           ? "0 0 0 3px rgba(0,0,0,0.2)"
//           : "0 1px 4px rgba(0,0,0,0.2)",
//       }}
//       onClick={() => handlePartClick(spot)}
//       onMouseEnter={() => {}} // tooltip handled by title
//       title={spot.label}
//     >
//       <div style={{
//         width: 6, height: 6, borderRadius: "50%",
//         background: activePart === spot.id ? "white" : "rgba(0,0,0,0.5)",
//       }}/>
//     </div>
//   ))}

//   {/* Hover label below diagram */}
//   <div style={{
//     marginTop: 10, fontFamily: "var(--mono)", fontSize: 9,
//     color: "var(--text3)", textAlign: "center", lineHeight: 1.6,
//   }}>
//     Click any region to examine
//   </div>
// </div>
//         </div>

//         <div>
//           {activePart && activeRegion ? (
//             <div className="fade-in">
//               <div className="card" style={{ padding:16, marginBottom:14, borderColor:"var(--accent)" }}>
//                 <div style={{ fontFamily:"var(--mono)", fontSize:9, color:"var(--accent)", letterSpacing:"0.1em", marginBottom:8 }}>
//                   {activeRegion.label.toUpperCase()}
//                 </div>
//                 <div style={{ fontFamily:"var(--sans)", fontSize:12, color:"var(--text2)", lineHeight:1.7, marginBottom:12 }}>
//                   {activeRegion.desc}
//                 </div>

//                 {/* Image viewer */}
//                 {modalImg && (
//                   <div style={{ position:"relative", marginBottom:12 }}>
//                     {modalImg.url ? (
//                       <img src={modalImg.url} alt={modalImg.title}
//                         style={{ width:"100%", borderRadius:8, maxHeight:220, objectFit:"contain", background:"var(--bg)", cursor:"zoom-in", border:"1px solid var(--border2)" }}
//                         onClick={() => setModalImg(m => ({...m, show:true}))}/>
//                     ) : (
//                       <div style={{ height:140, background:"var(--bg2)", borderRadius:8, display:"flex", flexDirection:"column",
//                         alignItems:"center", justifyContent:"center", border:"1px dashed var(--border2)", cursor:"pointer" }}
//                         onClick={() => setModalImg(m => ({...m, show:true}))}>
//                         <div style={{ fontSize:28, marginBottom:6 }}>📷</div>
//                         <div style={{ fontFamily:"var(--sans)", fontSize:11, color:"var(--text3)" }}>No image uploaded for this region</div>
//                         <div style={{ fontFamily:"var(--mono)", fontSize:9, color:"var(--text3)", marginTop:3 }}>Upload via admin → patient assets</div>
//                       </div>
//                     )}
//                     {modalImg.url && (
//                       <button className="btn btn-xs btn-primary" style={{ position:"absolute", bottom:8, right:8 }}
//                         onClick={() => setModalImg(m => ({...m, show:true}))}>
//                         🔍 Zoom / Pan
//                       </button>
//                     )}
//                   </div>
//                 )}

//                 {/* Label this finding */}
//                 <div>
//                   <div style={{ fontFamily:"var(--mono)", fontSize:9, color:"var(--text3)", letterSpacing:"0.1em", marginBottom:6 }}>
//                     LABEL YOUR FINDING
//                   </div>
//                   <div style={{ display:"flex", gap:8 }}>
//                     <input className="inp" style={{ flex:1 }} placeholder={`What do you see? e.g. "Scleral icterus present"`}
//                       value={labelInput} onChange={e => setLabelInput(e.target.value)}
//                       onKeyDown={e => { if (e.key==="Enter") addLabel(); }}/>
//                     <button className="btn btn-primary btn-sm" onClick={addLabel}>Add</button>
//                   </div>
//                   {studentLabels[activePart]?.length > 0 && (
//                     <div style={{ marginTop:8, display:"flex", flexWrap:"wrap", gap:4 }}>
//                       {studentLabels[activePart].map((l,i) => (
//                         <span key={i} className="tag" style={{ borderColor:"var(--green)", color:"var(--green)" }}>
//                           {l}
//                           <button onClick={() => setStudentLabels(p => ({...p,[activePart]:p[activePart].filter((_,j)=>j!==i)}))}
//                             style={{ background:"none", border:"none", color:"var(--text3)", cursor:"pointer", padding:"0 0 0 4px", fontSize:10 }}>×</button>
//                         </span>
//                       ))}
//                     </div>
//                   )}
//                 </div>
//               </div>
//             </div>
//           ) : (
//             <div style={{ height:"100%", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
//               padding:60, border:"1px dashed var(--border)", borderRadius:10, color:"var(--text3)" }}>
//               <div style={{ fontSize:36, marginBottom:12 }}>🫀</div>
//               <div style={{ fontFamily:"var(--sans)", fontSize:13 }}>Select a body region to examine</div>
//               <div style={{ fontFamily:"var(--mono)", fontSize:10, marginTop:6 }}>Click any highlighted body part</div>
//             </div>
//           )}

//           {/* Summary of labeled findings */}
//           {Object.keys(studentLabels).length > 0 && (
//             <div className="card2" style={{ padding:14 }}>
//               <div style={{ fontFamily:"var(--mono)", fontSize:9, color:"var(--text3)", letterSpacing:"0.1em", marginBottom:10 }}>
//                 YOUR HEAD-TO-TOE FINDINGS
//               </div>
//               {Object.entries(studentLabels).map(([region, labels]) => labels.length>0 && (
//                 <div key={region} style={{ marginBottom:8 }}>
//                   <span style={{ fontFamily:"var(--sans)", fontSize:11, color:"var(--text2)", fontWeight:500 }}>
//                     {regions.find(r=>r.id===region)?.label}:{" "}
//                   </span>
//                   <span style={{ fontFamily:"var(--sans)", fontSize:11, color:"var(--text3)" }}>
//                     {labels.join(", ")}
//                   </span>
//                 </div>
//               ))}
//             </div>
//           )}
//         </div>
//       </div>

//       {modalImg?.show && (
//         <ImageZoomModal src={modalImg.url} title={modalImg.title} onClose={() => setModalImg(m => ({...m, show:false}))}/>
//       )}
//     </div>
//   );
// }

/* ═══════════════════════════════════════════════════════════════════════
   SYSTEMIC EXAMINATION — Per image 3 spec
   System picker → Inspection/Palpation/Percussion/Auscultation → interactive per method
═══════════════════════════════════════════════════════════════════════ */
function playAuscultationSound(area, system) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();

  const profiles = {
    // Bowel sounds — random clicks
    bowel: () => {
      for (let i = 0; i < 6; i++) {
        setTimeout(() => {
          const buf = ctx.createBuffer(1, ctx.sampleRate * 0.04, ctx.sampleRate);
          const d = buf.getChannelData(0);
          for (let j = 0; j < d.length; j++) d[j] = (Math.random() * 2 - 1) * Math.exp(-j / 300);
          const src = ctx.createBufferSource();
          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0.3, ctx.currentTime);
          src.buffer = buf; src.connect(gain); gain.connect(ctx.destination);
          src.start();
        }, Math.random() * 2000);
      }
    },
    // Normal heart — lub dub
    heart: () => {
      const beat = (t) => {
        // S1 — lub
        const o1 = ctx.createOscillator();
        const g1 = ctx.createGain();
        o1.frequency.setValueAtTime(80, ctx.currentTime + t);
        o1.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + t + 0.12);
        g1.gain.setValueAtTime(0, ctx.currentTime + t);
        g1.gain.linearRampToValueAtTime(0.5, ctx.currentTime + t + 0.02);
        g1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.14);
        o1.connect(g1); g1.connect(ctx.destination);
        o1.start(ctx.currentTime + t); o1.stop(ctx.currentTime + t + 0.15);
        // S2 — dub
        const o2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        o2.frequency.setValueAtTime(100, ctx.currentTime + t + 0.3);
        o2.frequency.exponentialRampToValueAtTime(55, ctx.currentTime + t + 0.38);
        g2.gain.setValueAtTime(0, ctx.currentTime + t + 0.3);
        g2.gain.linearRampToValueAtTime(0.35, ctx.currentTime + t + 0.32);
        g2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.42);
        o2.connect(g2); g2.connect(ctx.destination);
        o2.start(ctx.currentTime + t + 0.3); o2.stop(ctx.currentTime + t + 0.45);
      };
      for (let i = 0; i < 4; i++) beat(i * 0.65);
    },
    // Vesicular breath sounds — soft whoosh
    vesicular: () => {
      for (let i = 0; i < 3; i++) {
        const t = i * 1.8;
        // Inspiration
        const bufI = ctx.createBuffer(1, ctx.sampleRate * 0.9, ctx.sampleRate);
        const dI = bufI.getChannelData(0);
        for (let j = 0; j < dI.length; j++) dI[j] = (Math.random() * 2 - 1) * 0.15 * Math.sin((j / dI.length) * Math.PI);
        const srcI = ctx.createBufferSource();
        const bpf = ctx.createBiquadFilter(); bpf.type = "bandpass"; bpf.frequency.value = 180; bpf.Q.value = 0.8;
        const gI = ctx.createGain(); gI.gain.value = 0.5;
        srcI.buffer = bufI; srcI.connect(bpf); bpf.connect(gI); gI.connect(ctx.destination);
        srcI.start(ctx.currentTime + t);
        // Expiration — softer
        const bufE = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
        const dE = bufE.getChannelData(0);
        for (let j = 0; j < dE.length; j++) dE[j] = (Math.random() * 2 - 1) * 0.07 * Math.sin((j / dE.length) * Math.PI);
        const srcE = ctx.createBufferSource();
        const gE = ctx.createGain(); gE.gain.value = 0.3;
        srcE.buffer = bufE; srcE.connect(gE); gE.connect(ctx.destination);
        srcE.start(ctx.currentTime + t + 1.0);
      }
    },
    // Reduced air entry — very faint
    reduced: () => {
      for (let i = 0; i < 3; i++) {
        const t = i * 1.8;
        const buf = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let j = 0; j < d.length; j++) d[j] = (Math.random() * 2 - 1) * 0.04 * Math.sin((j / d.length) * Math.PI);
        const src = ctx.createBufferSource();
        const bpf = ctx.createBiquadFilter(); bpf.type = "bandpass"; bpf.frequency.value = 150; bpf.Q.value = 1;
        src.buffer = buf; src.connect(bpf); bpf.connect(ctx.destination);
        src.start(ctx.currentTime + t);
      }
    },
    // Crepitations — fine crackles
    creps: () => {
      for (let i = 0; i < 40; i++) {
        const t = 0.6 + (i / 40) * 0.8 + Math.random() * 0.05;
        const buf = ctx.createBuffer(1, ctx.sampleRate * 0.008, ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let j = 0; j < d.length; j++) d[j] = (Math.random() * 2 - 1) * Math.exp(-j / 60);
        const src = ctx.createBufferSource();
        const g = ctx.createGain(); g.gain.value = 0.25;
        src.buffer = buf; src.connect(g); g.connect(ctx.destination);
        src.start(ctx.currentTime + t);
      }
    },
    // Asterixis check — silence with low hum
    neuro: () => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine"; o.frequency.value = 60;
      g.gain.setValueAtTime(0.08, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0, ctx.currentTime + 2);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 2);
    },
  };

  // Map area + system → sound profile
  const map = {
    abdominal: {
      default: profiles.bowel,
      "Umbilical": profiles.bowel,
      "Venous hum": () => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = "sine"; o.frequency.value = 55;
        g.gain.setValueAtTime(0.18, ctx.currentTime);
        g.gain.linearRampToValueAtTime(0, ctx.currentTime + 2.5);
        o.connect(g); g.connect(ctx.destination);
        o.start(); o.stop(ctx.currentTime + 2.5);
      },
    },
    cardiovascular: { default: profiles.heart },
    respiratory: {
      default: profiles.vesicular,
      "Right lower zone": () => { profiles.reduced(); setTimeout(() => profiles.creps(), 800); },
      "Left lower zone":  () => { profiles.reduced(); setTimeout(() => profiles.creps(), 800); },
    },
    neurological: { default: profiles.neuro },
  };

  const sysMap = map[system] || {};
  const fn = sysMap[area] || sysMap.default || profiles.heart;
  fn();
}





function SystemicExamPanel({ findings, assets, patient }) {
  const [system, setSystem] = useState(null);
  const [method, setMethod] = useState(null);
  const [palpResult, setPalpResult] = useState(null);
  const [percResult, setPercResult] = useState(null);
  const [ausArea, setAusArea] = useState(null);
  const [modalImg, setModalImg] = useState(null);
  const [studentComment, setStudentComment] = useState("");
  const [comments, setComments] = useState([]);

  const systems = [
    { id:"abdominal",      label:"Abdominal",     icon:"🫃", accent:"#3b9eff" },
    { id:"respiratory",    label:"Respiratory",    icon:"🫁", accent:"#8b5cf6" },
    { id:"cardiovascular", label:"Cardiovascular", icon:"❤️", accent:"#f87171" },
    { id:"neurological",   label:"Neurological",   icon:"🧠", accent:"#2dd4bf" },
  ];

  const methods = [
    { id:"inspection",   label:"Inspection",   icon:"👁",  desc:"Visual" },
    { id:"palpation",    label:"Palpation",    icon:"✋",  desc:"Touch" },
    { id:"percussion",   label:"Percussion",   icon:"🤜",  desc:"Resonance" },
    { id:"auscultation", label:"Auscultation", icon:"🩺",  desc:"Sound" },
  ];

  // ── All content data identical to original ──────────────────────
  const palpOptions = {
    abdominal:["Liver size & consistency","Spleen size","Kidneys","Fluid thrill","Tenderness","Guarding/rigidity","Masses","Murphy's sign"],
    respiratory:["Tracheal position","Chest expansion","Vocal fremitus","Apex beat"],
    cardiovascular:["Apex beat","Thrills","Heaves","Parasternal","Liver pulsation"],
    neurological:["Muscle tone","Reflexes","Plantar response","Coordination"],
  };
  const percOptions = {
    abdominal:["Shifting dullness","Liver dullness","Splenic dullness","Fluid thrill","Tympany"],
    respiratory:["Resonance upper zone","Resonance middle zone","Resonance lower zone","Basal dullness"],
    cardiovascular:["Cardiac borders","Tracheal"],
    neurological:["Deep tendon reflexes"],
  };
  const ausContent = {
    abdominal:{ areas:["All four quadrants","Epigastrium","Umbilical","Aortic bruit","Renal bruits","Venous hum"], findings:{"All four quadrants":"Bowel sounds present — normal frequency and pitch","Epigastrium":"No epigastric bruit. Bowel sounds heard.","Umbilical":"Venous hum may be heard — portal hypertension sign","Aortic bruit":"No aortic bruit detected","Renal bruits":"No renal bruits","Venous hum":"Cruveilhier-Baumgarten murmur may be present"} },
    respiratory:{ areas:["Right upper zone","Right middle zone","Right lower zone","Left upper zone","Left middle zone","Left lower zone"], findings:{"Right upper zone":"Normal vesicular breath sounds","Right middle zone":"Normal vesicular breath sounds","Right lower zone":"Reduced air entry. Fine crepitations. Dull on percussion.","Left upper zone":"Normal vesicular breath sounds","Left middle zone":"Normal vesicular breath sounds","Left lower zone":"Reduced air entry. Dull — possible pleural effusion."} },
    cardiovascular:{ areas:["Aortic (2nd ICS RSB)","Pulmonary (2nd ICS LSB)","Tricuspid (4th ICS LSB)","Mitral/Apex (5th ICS MCL)"], findings:{"Aortic (2nd ICS RSB)":"S1 S2 heard. No murmur.","Pulmonary (2nd ICS LSB)":"S1 S2 heard. No murmur.","Tricuspid (4th ICS LSB)":"S1 S2 heard. No significant murmur.","Mitral/Apex (5th ICS MCL)":"Apex beat felt. S1 S2 heard. No murmur."} },
    neurological:{ areas:["Speech","Cranial nerves","Reflexes","Asterixis"], findings:{"Speech":"Normal speech. No dysarthria.","Cranial nerves":"Cranial nerves grossly intact.","Reflexes":"Deep tendon reflexes 2+ bilaterally.","Asterixis":"POSITIVE — Flapping tremor on wrist extension. Early hepatic encephalopathy."} },
  };
  const getPalpFinding = q => ({ "Liver size & consistency":"Liver not distinctly palpable — advanced cirrhosis with shrunken liver.","Spleen size":"Mild splenomegaly — tip 2cm below costal margin on inspiration.","Kidneys":"Not palpable — normal.","Fluid thrill":"POSITIVE — Significant ascites (>1L).","Tenderness":"Abdomen soft, non-tender.","Guarding/rigidity":"No guarding. No rigidity.","Masses":"No intra-abdominal masses.","Murphy's sign":"Negative.","Tracheal position":"Central — no deviation.","Chest expansion":"Mildly reduced at bases.","Vocal fremitus":"Reduced at bilateral bases.","Apex beat":"5th ICS midclavicular — not displaced.","Thrills":"None.","Heaves":"No parasternal heave." }[q] || "No abnormal finding recorded.");
  const getPercFinding = q => ({ "Shifting dullness":"POSITIVE — Confirm with patient rolled to side.","Liver dullness":"Dull over right hypochondrium.","Splenic dullness":"Dull over left hypochondrium.","Fluid thrill":"POSITIVE — confirmed.","Tympany":"Over umbilical and epigastric regions.","Resonance upper zone":"Normal.","Resonance middle zone":"Normal.","Resonance lower zone":"Dullness at bilateral bases.","Basal dullness":"Bilateral — consistent with effusion." }[q] || "No abnormal finding.");
  const inspectionData = { abdominal:"Abdomen distended. Flanks full. Umbilicus everted. Dilated superficial veins (caput medusae). Reduced respiratory movement. No visible pulsations. No scars.", respiratory:"Mild tachypnea. Abdominothoracic breathing. No accessory muscle use at rest. Symmetrical.", cardiovascular:"No precordial bulge. No visible pulsations. No deformity.", neurological:"Conscious, oriented. Mild psychomotor slowing. No involuntary movements at rest." };

  const getInspectionAsset = () => {
    const keywords = { abdominal:["abdomen","distension"], respiratory:["chest","xray"], cardiovascular:["ecg","cardiac"], neurological:["neuro"] };
    const kws = keywords[system] || [];
    const asset = assets?.find(a => kws.some(kw => a.label?.toLowerCase().includes(kw) || a.asset_type?.toLowerCase().includes(kw)));
    if (!asset) return null;
    const { data } = supabase.storage.from("patient-assets").getPublicUrl(asset.storage_path);
    return { url: data?.publicUrl, label: asset.label };
  };

  const activeSystem = systems.find(s => s.id === system);

  return (
    // newer ascept ratio 
    <div style={{ padding: "100px 50px",  marginLeft: "100px", marginRight: "30px" }}>
      <PanelHeading
        index="03 — 13"
        title="Systemic Exam"
        subtitle="Choose a body system then select your examination method — inspection, palpation, percussion, or auscultation."
        accent="var(--amber)"
      />

      {/* System selector — horizontal editorial tabs */}
      <div style={{ marginBottom: 28 }}>
        <div style={{
          fontFamily: "var(--mono)", fontSize: 9, color: "var(--text3)",
          letterSpacing: "0.14em", textTransform: "uppercase", marginBottom: 12,
        }}>
          Select System
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
          {systems.map((s, i) => (
            <motion.button
              key={s.id}
              onClick={() => { setSystem(s.id); setMethod(null); setPalpResult(null); setPercResult(null); setAusArea(null); }}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, duration: 0.4, ease: EASE_EXPO }}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              style={{
                padding: "16px 12px", border: "1px solid",
                borderColor: system === s.id ? s.accent : "var(--border2)",
                borderTop: system === s.id ? `3px solid ${s.accent}` : "3px solid transparent",
                borderRadius: 8, background: system === s.id ? `${s.accent}10` : "rgba(255,255,255,0.6)",
                cursor: "pointer", textAlign: "center", transition: "all 0.2s",
              }}
            >
              <div style={{ fontSize: 22, marginBottom: 6 }}>{s.icon}</div>
              <div style={{
                fontFamily: "var(--display)", fontWeight: 700,
                fontSize: 12, letterSpacing: "0.04em", textTransform: "uppercase",
                color: system === s.id ? s.accent : "var(--text2)",
              }}>
                {s.label}
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {system && (
          <motion.div
            key={system}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.38, ease: EASE_EXPO }}
          >
            <MarqueeStrip
              items={["Inspection", "Palpation", "Percussion", "Auscultation", activeSystem?.label || ""]}
              accent={activeSystem?.accent || "var(--accent)"}
            />

            {/* Method selector — icon row */}
            <div style={{
              display: "grid", gridTemplateColumns: "repeat(4,1fr)",
              gap: 8, marginBottom: 24,
            }}>
              {methods.map((m, i) => (
                <motion.button
                  key={m.id}
                  onClick={() => { setMethod(m.id); setPalpResult(null); setPercResult(null); setAusArea(null); }}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05, duration: 0.35, ease: EASE_EXPO }}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.96 }}
                  style={{
                    padding: "14px 8px", border: "1px solid",
                    borderColor: method === m.id ? (activeSystem?.accent || "var(--accent)") : "var(--border2)",
                    borderBottom: method === m.id ? `3px solid ${activeSystem?.accent || "var(--accent)"}` : "3px solid transparent",
                    borderRadius: 8, background: "rgba(255,255,255,0.6)",
                    cursor: "pointer", textAlign: "center", transition: "all 0.18s",
                  }}
                >
                  <div style={{ fontSize: 22, marginBottom: 6 }}>{m.icon}</div>
                  <div style={{
                    fontFamily: "var(--display)", fontWeight: 700,
                    fontSize: 11, letterSpacing: "0.06em", textTransform: "uppercase",
                    color: method === m.id ? (activeSystem?.accent || "var(--accent)") : "var(--text2)",
                  }}>
                    {m.label}
                  </div>
                  <div style={{
                    fontFamily: "var(--mono)", fontSize: 9,
                    color: "var(--text3)", marginTop: 2,
                  }}>
                    {m.desc}
                  </div>
                </motion.button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              {/* INSPECTION */}
              {method === "inspection" && (
                <motion.div key="inspection"
                  initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35, ease: EASE_EXPO }}
                >
                  <div style={{
                    fontFamily: "var(--mono)", fontSize: 9, letterSpacing: "0.14em",
                    textTransform: "uppercase", marginBottom: 12,
                    color: activeSystem?.accent || "var(--accent)",
                  }}>
                    Inspection — {activeSystem?.label}
                  </div>

                  {(() => {
                    const asset = getInspectionAsset();
                    return asset ? (
                      <div style={{ position: "relative", marginBottom: 16 }}>
                        <img src={asset.url} alt={asset.label}
                          style={{ width: "100%", maxHeight: 280, objectFit: "contain", borderRadius: 8, background: "var(--bg2)", border: "1px solid var(--border2)", cursor: "zoom-in" }}
                          onClick={() => setModalImg({ url: asset.url, title: asset.label, show: true })}
                        />
                        <button className="btn btn-xs btn-primary" style={{ position: "absolute", bottom: 10, right: 10 }}
                          onClick={() => setModalImg({ url: asset.url, title: asset.label, show: true })}>
                          🔍 Zoom
                        </button>
                      </div>
                    ) : (
                      <div style={{ height: 100, background: "var(--bg2)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", border: "1px dashed var(--border2)", marginBottom: 16 }}>
                        <div style={{ textAlign: "center", color: "var(--text3)" }}>
                          <div style={{ fontSize: 20, marginBottom: 4 }}>🖼</div>
                          <div style={{ fontFamily: "var(--mono)", fontSize: 10 }}>No inspection image uploaded</div>
                        </div>
                      </div>
                    );
                  })()}

                  <p style={{ fontFamily: "var(--sans)", fontSize: 13.5, color: "var(--text2)", lineHeight: 1.85, fontWeight: 300, marginBottom: 16 }}>
                    {inspectionData[system]}
                  </p>

                  <div style={{ fontFamily: "var(--mono)", fontSize: 9, color: "var(--text3)", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 8 }}>
                    Your Comment
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input className="inp" style={{ flex: 1 }} placeholder="Describe what you see…"
                      value={studentComment} onChange={e => setStudentComment(e.target.value)}
                      onKeyDown={e => { if (e.key === "Enter" && studentComment.trim()) { setComments(p => [...p, { system, method: "inspection", text: studentComment }]); setStudentComment(""); }}}
                    />
                    <motion.button className="btn btn-primary btn-sm" whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}
                      onClick={() => { if (studentComment.trim()) { setComments(p => [...p, { system, method: "inspection", text: studentComment }]); setStudentComment(""); }}}
                      style={{ fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.06em" }}>
                      Add
                    </motion.button>
                  </div>
                </motion.div>
              )}

              {/* PALPATION */}
              {method === "palpation" && (
                <motion.div key="palpation"
                  initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35, ease: EASE_EXPO }}
                >
                  <div style={{ fontFamily: "var(--mono)", fontSize: 9, color: "var(--amber)", letterSpacing: "0.14em", textTransform: "uppercase", marginBottom: 14 }}>
                    What do you want to palpate?
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                    {(palpOptions[system] || []).map((opt, i) => (
                      <motion.button
                        key={opt}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.04, duration: 0.32, ease: EASE_EXPO }}
                        onClick={() => setPalpResult({ query: opt, finding: getPalpFinding(opt) })}
                        style={{
                          textAlign: "left", padding: "14px 16px",
                          border: "none", borderBottom: "1px solid var(--border)",
                          background: palpResult?.query === opt ? "var(--amber-dim)" : "transparent",
                          cursor: "pointer", fontFamily: "var(--sans)", fontSize: 13,
                          color: palpResult?.query === opt ? "var(--amber)" : "var(--text2)",
                          fontWeight: palpResult?.query === opt ? 500 : 300,
                          transition: "all 0.15s", display: "flex", alignItems: "center", justifyContent: "space-between",
                        }}
                      >
                        {opt}
                        {palpResult?.query === opt && (
                          <span style={{ fontFamily: "var(--mono)", fontSize: 9, color: "var(--amber)" }}>→</span>
                        )}
                      </motion.button>
                    ))}
                  </div>
                  <AnimatePresence>
                    {palpResult && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: EASE_EXPO }}
                        style={{ marginTop: 16, padding: "16px 20px", borderLeft: "3px solid var(--amber)", background: "var(--amber-dim)" }}
                      >
                        <div style={{ fontFamily: "var(--mono)", fontSize: 9, color: "var(--amber)", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 8 }}>
                          {palpResult.query}
                        </div>
                        <p style={{ fontFamily: "var(--sans)", fontSize: 13.5, color: "var(--text)", lineHeight: 1.8, fontWeight: 300 }}>
                          {palpResult.finding}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )}

              {/* PERCUSSION */}
              {method === "percussion" && (
                <motion.div key="percussion"
                  initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35, ease: EASE_EXPO }}
                >
                  <div style={{ fontFamily: "var(--mono)", fontSize: 9, color: "var(--green)", letterSpacing: "0.14em", textTransform: "uppercase", marginBottom: 14 }}>
                    Where do you want to percuss?
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                    {(percOptions[system] || []).map((opt, i) => (
                      <motion.button
                        key={opt}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.04, duration: 0.32, ease: EASE_EXPO }}
                        onClick={() => setPercResult({ query: opt, finding: getPercFinding(opt) })}
                        style={{
                          textAlign: "left", padding: "14px 16px",
                          border: "none", borderBottom: "1px solid var(--border)",
                          background: percResult?.query === opt ? "var(--green-dim)" : "transparent",
                          cursor: "pointer", fontFamily: "var(--sans)", fontSize: 13,
                          color: percResult?.query === opt ? "var(--green)" : "var(--text2)",
                          fontWeight: percResult?.query === opt ? 500 : 300,
                          transition: "all 0.15s", display: "flex", alignItems: "center", justifyContent: "space-between",
                        }}
                      >
                        {opt}
                        {percResult?.query === opt && (
                          <span style={{ fontFamily: "var(--mono)", fontSize: 9, color: "var(--green)" }}>→</span>
                        )}
                      </motion.button>
                    ))}
                  </div>
                  <AnimatePresence>
                    {percResult && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: EASE_EXPO }}
                        style={{ marginTop: 16, padding: "16px 20px", borderLeft: "3px solid var(--green)", background: "var(--green-dim)" }}
                      >
                        <div style={{ fontFamily: "var(--mono)", fontSize: 9, color: "var(--green)", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 8 }}>
                          {percResult.query}
                        </div>
                        <p style={{ fontFamily: "var(--sans)", fontSize: 13.5, color: "var(--text)", lineHeight: 1.8, fontWeight: 300 }}>
                          {percResult.finding}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )}

              {/* AUSCULTATION */}
              {method === "auscultation" && (
                <motion.div key="auscultation"
                  initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35, ease: EASE_EXPO }}
                >
                  <div style={{ fontFamily: "var(--mono)", fontSize: 9, color: "var(--red)", letterSpacing: "0.14em", textTransform: "uppercase", marginBottom: 14 }}>
                    🩺 Select an auscultation area
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                    {(ausContent[system]?.areas || []).map((area, i) => (
                      <motion.button
                        key={area}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.04, duration: 0.32, ease: EASE_EXPO }}
                        onClick={() => { setAusArea(area); playAuscultationSound(area, system); }}
                        style={{
                          textAlign: "left", padding: "14px 16px",
                          border: "none", borderBottom: "1px solid var(--border)",
                          background: ausArea === area ? "var(--red-dim)" : "transparent",
                          cursor: "pointer", fontFamily: "var(--sans)", fontSize: 13,
                          color: ausArea === area ? "var(--red)" : "var(--text2)",
                          fontWeight: ausArea === area ? 500 : 300,
                          transition: "all 0.15s", display: "flex", alignItems: "center", justifyContent: "space-between",
                        }}
                      >
<span>🔊 {area} <span style={{ fontFamily:"var(--mono)", fontSize:8, color:"var(--text3)", marginLeft:4 }}>▶ tap to listen</span></span>                        {ausArea === area && (
                          <span style={{ fontFamily: "var(--mono)", fontSize: 9, color: "var(--red)" }}>→</span>
                        )}
                      </motion.button>
                    ))}
                  </div>
                  <AnimatePresence>
                    {ausArea && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: EASE_EXPO }}
                        style={{ marginTop: 16, padding: "16px 20px", borderLeft: "3px solid var(--red)", background: "var(--red-dim)" }}
                      >
                       <div style={{ fontFamily:"var(--mono)", fontSize:9, color:"var(--red)", letterSpacing:"0.12em", textTransform:"uppercase", marginBottom:8, display:"flex", alignItems:"center", gap:8 }}>
  <div style={{ width:6, height:6, borderRadius:"50%", background:"var(--red)", animation:"pulse 1s ease-in-out infinite" }}/>
  {ausArea} — PLAYING
</div>
                        <p style={{ fontFamily: "var(--sans)", fontSize: 13.5, color: "var(--text)", lineHeight: 1.8, fontWeight: 300 }}>
                          {ausContent[system]?.findings?.[ausArea] || "No abnormal sounds recorded."}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Comments log */}
            <AnimatePresence>
              {comments.filter(c => c.system === system).length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  style={{ marginTop: 28, paddingTop: 20, borderTop: "1px solid var(--border)" }}
                >
                  <div style={{ fontFamily: "var(--mono)", fontSize: 9, color: "var(--text3)", letterSpacing: "0.14em", textTransform: "uppercase", marginBottom: 12 }}>
                    Your Comments — {activeSystem?.label}
                  </div>
                  {comments.filter(c => c.system === system).map((c, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      style={{ padding: "10px 14px", marginBottom: 8, borderLeft: `2px solid ${activeSystem?.accent || "var(--accent)"}`, fontFamily: "var(--sans)", fontSize: 12.5, color: "var(--text2)", fontWeight: 300 }}
                    >
                      <span className="tag" style={{ marginRight: 8, fontSize: 9 }}>{c.method}</span>
                      {c.text}
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {modalImg?.show && (
        <ImageZoomModal src={modalImg.url} title={modalImg.title} onClose={() => setModalImg(m => ({ ...m, show: false }))} />
      )}
    </div>
  );
} 

/* ═══════════════════════════════════════════════════════════════════════
   INVESTIGATIONS PANEL — Student requests specific reports
═══════════════════════════════════════════════════════════════════════ */
function InvestigationsPanel({ assets }) {
  const [requested,      setRequested]      = useState([]);
  const [shown,          setShown]          = useState([]);
  const [modalImg,       setModalImg]       = useState(null);
  const [customRequest,  setCustomRequest]  = useState("");
 
  const availableInvestigations = [
    { id: "cbc",       label: "CBC / Full Blood Count",      icon: "🩸", types: ["blood_report","cbc","lab_report"] },
    { id: "lft",       label: "Liver Function Test (LFT)",   icon: "🔬", types: ["blood_report","lft","lab_report"] },
    { id: "kft",       label: "Kidney Function Test (KFT)",  icon: "🧪", types: ["kft","lab_report"] },
    { id: "coag",      label: "PT / INR / Coagulation",      icon: "💉", types: ["lab_report","blood_report"] },
    { id: "usg",       label: "Abdomen USG",                 icon: "🔊", types: ["ultrasound","usg","abdomen"] },
    { id: "xray",      label: "Chest X-Ray",                 icon: "🫁", types: ["xray"] },
    { id: "ecg",       label: "ECG / 12 Lead",               icon: "❤️", types: ["ecg"] },
    { id: "ct",        label: "CT Abdomen",                  icon: "🧠", types: ["ct"] },
    { id: "histo",     label: "Histopathology / Biopsy",     icon: "🔭", types: ["histopathology"] },
    { id: "endoscopy", label: "Upper GI Endoscopy",          icon: "🩺", types: ["other"] },
    { id: "lfmarkers", label: "AFP / Tumour Markers",        icon: "📊", types: ["lab_report"] },
    { id: "culture",   label: "Blood / Urine Culture",       icon: "🧫", types: ["other"] },
  ];
 
  const getAssetsForInvestigation = (inv) =>
    (assets || []).filter(a =>
      inv.types.some(t =>
        a.asset_type?.toLowerCase() === t ||
        a.label?.toLowerCase().includes(t.replace(/_/g, " "))
      )
    );
 
  const requestInvestigation = (inv) => {
    if (requested.includes(inv.id)) return;
    setRequested(p => [...p, inv.id]);
    const matched = getAssetsForInvestigation(inv);
    setShown(p => [...p, { id: inv.id, label: inv.label, icon: inv.icon, assets: matched }]);
  };
 
  const getAssetUrl = (path) => {
    const { data } = supabase.storage.from("patient-assets").getPublicUrl(path);
    return data?.publicUrl;
  };
 
  const textFindings = {
    cbc:       "Hb: 8.2 g/dL (↓ Anaemia) | WBC: 3,200/μL (↓ Hypersplenism) | Platelets: 68,000/μL (↓ Thrombocytopenia due to portal hypertension / hypersplenism)",
    lft:       "Total Bilirubin: 4.8 mg/dL (↑) | AST: 68 U/L (↑) | ALT: 42 U/L (↑) | AST:ALT ratio >1.5 (alcoholic liver pattern) | Albumin: 2.4 g/dL (↓) | ALP: 165 U/L (↑)",
    kft:       "Creatinine: 1.1 mg/dL (borderline) | BUN: 22 mg/dL | Sodium: 128 mEq/L (↓ Hyponatraemia) | Potassium: 3.2 mEq/L (↓)",
    coag:      "PT: 22 seconds | INR: 1.9 (PROLONGED — indicates liver synthetic dysfunction)",
    usg:       "Liver: Shrunken, coarse echotexture — cirrhosis. Portal vein: 14mm (dilated — portal hypertension). Moderate ascites. Spleen: 14cm (splenomegaly). No focal lesion.",
    xray:      "Cardiomegaly absent. Bilateral basal haziness. Possible minimal pleural effusion. Elevated diaphragm (ascites pushing up).",
    ecg:       "Sinus tachycardia. Rate 96/min. No ST changes. No significant ischaemia.",
    endoscopy: "Endoscopy: Oesophageal varices Grade II. No active bleeding. Mild portal hypertensive gastropathy.",
    lfmarkers: "AFP: 18 ng/mL (mildly elevated — follow up, no definitive HCC evidence on USG currently)",
  };
 
  return (
    <div className="fade-up" style={{ padding: 24 }}>
      <div style={{ marginBottom: 16 }}>
        <div style={{
          fontFamily: "var(--condensed)", fontWeight: 900, fontSize: 18,
          color: "var(--bone)", marginBottom: 3,
          letterSpacing: "-0.02em", textTransform: "uppercase",
        }}>
          Investigations
        </div>
        <div style={{ fontFamily: "var(--sans)", fontSize: 12, color: "var(--bone-3)" }}>
          Select which investigations to order. Results appear upon request.
        </div>
      </div>
 
      <div style={{ marginBottom: 20 }}>
        <div style={{
          fontFamily: "var(--mono)", fontSize: 9, color: "var(--bone-3)",
          letterSpacing: "0.1em", marginBottom: 10,
        }}>
          AVAILABLE INVESTIGATIONS — SELECT TO ORDER
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
          {availableInvestigations.map(inv => {
            const done = requested.includes(inv.id);
            return (
              <button key={inv.id} onClick={() => requestInvestigation(inv)}
                className={`btn ${done ? "btn-green" : ""}`}
                style={{
                  justifyContent: "flex-start", gap: 8, padding: "11px 14px", fontSize: 12,
                  borderColor: done ? "var(--vital)" : "var(--bone-5)",
                  color: done ? "var(--vital)" : "var(--bone-2)",
                }}>
                <span style={{ fontSize: 16 }}>{inv.icon}</span>
                <span>{inv.label}</span>
                {done && <span style={{ marginLeft: "auto", fontSize: 10 }}>✓</span>}
              </button>
            );
          })}
        </div>
 
        <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
          <input className="inp" style={{ flex: 1 }}
            placeholder="Order a custom investigation…"
            value={customRequest}
            onChange={e => setCustomRequest(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter" && customRequest.trim()) {
                setShown(p => [...p, { id: `custom_${Date.now()}`, label: customRequest, icon: "📋", assets: [], custom: true }]);
                setCustomRequest("");
              }
            }}/>
          <button className="btn btn-sm" onClick={() => {
            if (customRequest.trim()) {
              setShown(p => [...p, { id: `custom_${Date.now()}`, label: customRequest, icon: "📋", assets: [], custom: true }]);
              setCustomRequest("");
            }
          }}>
            Order
          </button>
        </div>
      </div>
 
      {/* Results */}
      {shown.length > 0 && (
        <div>
          <div style={{
            fontFamily: "var(--mono)", fontSize: 9, color: "var(--bone-3)",
            letterSpacing: "0.1em", marginBottom: 12,
          }}>
            INVESTIGATION RESULTS
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {shown.map(inv => (
              <div key={inv.id} className="card2 fade-in" style={{ padding: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                  <span style={{ fontSize: 18 }}>{inv.icon}</span>
                  <span style={{
                    fontFamily: "var(--sans)", fontSize: 14,
                    fontWeight: 600, color: "var(--bone)",
                  }}>
                    {inv.label}
                  </span>
                  {inv.custom && (
                    <span className="tag" style={{
                      marginLeft: "auto", borderColor: "var(--amber)", color: "var(--amber)",
                    }}>
                      Custom
                    </span>
                  )}
                </div>
 
                {inv.assets?.length > 0 ? (
                  inv.assets.map(asset => {
                    const url = getAssetUrl(asset.storage_path);
                    return (
                      <div key={asset.id} style={{ marginBottom: 10 }}>
                        <div style={{
                          fontFamily: "var(--mono)", fontSize: 9,
                          color: "var(--bone-3)", marginBottom: 6,
                        }}>
                          {asset.label}
                        </div>
                        <div style={{ position: "relative" }}>
                          <img src={url} alt={asset.label}
                            style={{
                              width: "100%", borderRadius: 8, maxHeight: 300,
                              objectFit: "contain",
                              /* ✅ FIX Step 15b: image bg uses ground-2 not bg */
                              background: "var(--ground-2)",
                              cursor: "zoom-in", border: "1px solid var(--bone-5)",
                            }}
                            onClick={() => setModalImg({ url, title: asset.label, show: true })}
                          />
                          <button className="btn btn-xs btn-primary"
                            style={{ position: "absolute", bottom: 8, right: 8 }}
                            onClick={() => setModalImg({ url, title: asset.label, show: true })}>
                            🔍 Zoom
                          </button>
                        </div>
                        {asset.metadata?.findings && (
                          <div style={{
                            marginTop: 8, padding: "10px 12px",
                            background: "var(--ground-3)", borderRadius: 6,
                            /* ✅ FIX Step 15c: border uses blood not accent */
                            borderLeft: "2px solid var(--blood)",
                            fontFamily: "var(--sans)", fontSize: 12,
                            color: "var(--bone-2)", lineHeight: 1.7,
                          }}>
                            {asset.metadata.findings}
                          </div>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div style={{
                    padding: "12px 0 12px 12px",
                    fontFamily: "var(--sans)", fontSize: 13,
                    color: "var(--bone-2)", lineHeight: 1.8,
                    /* ✅ FIX Step 15c: text findings border uses bone-5 not border2 */
                    borderLeft: "2px solid var(--bone-5)",
                  }}>
                    {textFindings[inv.id] || (
                      inv.custom
                        ? "Awaiting results. No abnormality detected based on clinical context."
                        : "No image uploaded for this investigation. Contact administrator."
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
 
      {modalImg?.show && (
        <ImageZoomModal
          src={modalImg.url} title={modalImg.title}
          onClose={() => setModalImg(m => ({ ...m, show: false }))}
        />
      )}
    </div>
  );
}
  

/* ═══════════════════════════════════════════════════════════════════════
   DIAGNOSIS PANEL
═══════════════════════════════════════════════════════════════════════ */
function DiagnosisPanel({ stage, onSubmit, diagnosisInput, setDiagnosisInput }) {
  /* ✅ FIX Step 16 (DiagnosisPanel colors):
     provisional → amber, differential → bone, final → vital */
  const stageInfo = {
    provisional_diagnosis: {
      title: "Provisional Diagnosis",
      desc:  "Based on history and examination, state your working diagnosis.",
      icon:  "💡",
      color: "var(--amber)",
    },
    differential: {
      title: "Differential Diagnoses",
      desc:  "List 3–5 differentials with your reasoning for each.",
      icon:  "⚖️",
      color: "var(--bone)",
    },
    final_diagnosis: {
      title: "Final Diagnosis",
      desc:  "After reviewing all investigations, confirm your diagnosis.",
      icon:  "✅",
      color: "var(--vital)",
    },
  };
  const info = stageInfo[stage];
 
  return (
    <div style={{ maxWidth: 560, margin: "0 auto", padding: 32 }} className="fade-up">
      <div style={{ textAlign: "center", marginBottom: 32 }}>
        <div style={{ fontSize: 52, marginBottom: 12 }}>{info.icon}</div>
        <div style={{
          fontFamily: "var(--condensed)", fontWeight: 900,
          fontSize: 24, color: info.color, marginBottom: 8,
          letterSpacing: "-0.03em", textTransform: "uppercase",
        }}>
          {info.title}
        </div>
        <div style={{
          fontFamily: "var(--sans)", fontSize: 13,
          color: "var(--bone-3)", lineHeight: 1.6,
        }}>
          {info.desc}
        </div>
      </div>
 
      <textarea
        className="inp"
        rows={5}
        style={{
          resize: "none", borderRadius: 10, fontSize: 14, lineHeight: 1.7,
          /* ✅ FIX Step 16a: border uses bone-5 fallback not border2 */
          borderColor: diagnosisInput.trim() ? info.color : "var(--bone-5)",
        }}
        placeholder={
          stage === "differential"
            ? "1. Decompensated CLD (Alcoholic Liver Cirrhosis)\n2. Nephrotic syndrome\n3. Congestive Cardiac Failure\n4. Malignancy with ascites"
            : "e.g. Decompensated Chronic Liver Disease secondary to Alcoholic Liver Disease"
        }
        value={diagnosisInput}
        onChange={e => setDiagnosisInput(e.target.value)}
      />
 
      {stage === "final_diagnosis" && (
        <button className="btn btn-primary" onClick={onSubmit}
          disabled={!diagnosisInput.trim()}
          style={{
            width: "100%", justifyContent: "center",
            padding: "14px 0", borderRadius: 10, fontSize: 14, marginTop: 16,
          }}>
          Submit for Evaluation →
        </button>
      )}
    </div>
  );
} 

/* ═══════════════════════════════════════════════════════════════════════
   CASE STUDY WRITER (Post-final-diagnosis)
═══════════════════════════════════════════════════════════════════════ */

async function generateCaseStudySections(patient, evaluation, findings, diagnosis, transcript) {
  /* Build a rich context string for the AI */
  const vitals = patient?.vitals_json || {};
  const vitalsText = [
    vitals.hr    && `Heart Rate: ${vitals.hr} bpm`,
    vitals.bp    && `Blood Pressure: ${vitals.bp} mmHg`,
    vitals.rr    && `Respiratory Rate: ${vitals.rr}/min`,
    vitals.temp  && `Temperature: ${vitals.temp}°C`,
    vitals.spo2  && `SpO₂: ${vitals.spo2}%`,
    vitals.weight&& `Weight: ${vitals.weight} kg`,
  ].filter(Boolean).join(" | ") || "Not recorded";

  const findingsText = (findings || [])
    .map(f => `${f.finding_name} (${f.examination_type}): ${f.is_positive ? "POSITIVE" : "NEGATIVE"}${f.description ? " — " + f.description : ""}`)
    .join("\n") || "No findings recorded";

  const diffList = (diagnosis?.differential_diagnoses || [])
    .map((d, i) => `${i + 1}. ${d}`).join("\n") || "Not available";

  const invList = (diagnosis?.key_investigations || [])
    .join(", ") || "Not specified";

  const pearlsList = (diagnosis?.clinical_pearls || [])
    .map((p, i) => `${i + 1}. ${p}`).join("\n") || "";

  const systemPrompt = `You are a senior medical educator writing a formal Medicine Long Case Sheet 
for an Indian medical college (MBBS/MD level). 
Write in formal clinical language. Be thorough, accurate, and structured.
Use third person. Do NOT use markdown, headers, or bullet points in your output.
Each section you write should be plain prose paragraphs as they would appear in a printed long case sheet.
Respond ONLY with valid JSON — no markdown, no code blocks, no preamble.`;

  const userPrompt = `Generate all sections of a Medicine Long Case Sheet using the data below.

PATIENT DATA:
Name: ${patient.name} | Age: ${patient.age}y | Sex: ${patient.sex} | Occupation: ${patient.occupation || "Not specified"}
Chief Complaint: "${patient.chief_complaint}"
Vitals: ${vitalsText}
Specialty: ${patient.specialty} | Difficulty: ${patient.difficulty}

CASE BACKGROUND (confidential clinical notes):
${patient.case_background || "Not available"}

EXAMINATION FINDINGS FROM DATABASE:
${findingsText}

CORRECT DIAGNOSIS: ${diagnosis?.correct_diagnosis || evaluation?.correct_diagnosis || "Unknown"}
DIFFERENTIAL DIAGNOSES:
${diffList}
KEY INVESTIGATIONS ORDERED: ${invList}
MANAGEMENT: ${diagnosis?.management || evaluation?.management || "Standard management per guidelines"}
CLINICAL PEARLS:
${pearlsList}

STUDENT PERFORMANCE:
Score: ${evaluation?.score || 0}/100 | Grade: ${evaluation?.grade || "—"}
History Score: ${evaluation?.history_score || 0}/25 | Exam Score: ${evaluation?.exam_score || 0}/25
Investigation Score: ${evaluation?.investigation_score || 0}/25 | Diagnosis Score: ${evaluation?.diagnosis_score || 0}/25

STUDENT'S HEAD-TO-TOE OBSERVATIONS:
${notes.map(n => `[${n.viewLabel}] ${n.text}`).join("\n") || "None"}

CONVERSATION TRANSCRIPT (student-patient interaction):
${transcript ? transcript.slice(0, 3000) : "Not available"}

Now write EACH section as it would appear in a printed Indian medical long case sheet.
Respond with this exact JSON structure (all values are plain prose strings, no markdown):

{
  "history_presenting": "Full history of presenting illness using SOCRATES. Include onset, duration, progression, character, radiation, associated factors, relieving/aggravating factors, severity. 3-4 paragraphs.",
  "past_history": "Past medical history, surgical history, hospitalizations, known comorbidities, allergies. 1-2 paragraphs.",
  "family_history": "Family history of similar or related conditions. Hereditary conditions if relevant. 1 paragraph.",
  "personal_history": "Dietary habits, bowel and bladder habits, sleep, addictions (alcohol, tobacco, other substances with quantity and duration), marital status, socioeconomic status. 1-2 paragraphs.",
  "general_examination": "General physical examination findings written formally: build, nourishment, consciousness, orientation, pallor, icterus, cyanosis, clubbing, lymphadenopathy, edema, vital signs interpretation. 2 paragraphs.",
  "systemic_examination": "Systematic examination of the relevant system(s): inspection, palpation, percussion, auscultation findings. Cover all relevant systems. 3-4 paragraphs.",
  "investigations": "All relevant investigations with their results and interpretation. Haematological, biochemical, microbiological, radiological findings as applicable. 2-3 paragraphs.",
  "provisional_diagnosis": "Provisional diagnosis with clinical reasoning — what features led to this diagnosis. 1 paragraph.",
  "differential_diagnosis": "All differential diagnoses listed with brief reasoning for each and why the final diagnosis was favoured over them. 2 paragraphs.",
  "case_summary": "Complete case summary in 150-200 words: patient identity, chief complaint, key positive and negative findings, investigations, diagnosis, and planned management. Suitable for oral case presentation."
}`;

  const raw = await callModel(
    MODELS.EVALUATION,
    systemPrompt,
    [{ role: "user", content: userPrompt }],
    2800
  );

  const clean = raw.replace(/```json|```/g, "").trim();
  return JSON.parse(clean);
}


/* ── PDF generation using jsPDF loaded from CDN ─────────────────── */
async function downloadCasePDF(patient, sections, evaluation, diagnosis) {
  /* Dynamically load jsPDF from CDN */
  if (!window.jspdf) {
    await new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
      s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  if (!window.jspdf?.jsPDF) {
    await new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js";
      s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const W  = doc.internal.pageSize.getWidth();
  const H  = doc.internal.pageSize.getHeight();
  const ML = 18; // margin left
  const MR = 18; // margin right
  const TW = W - ML - MR; // text width
  const FOOTER_H = 12;

  // ── Color palette ──
  const C = {
    black:    [10, 10, 10],
    dark:     [30, 30, 30],
    mid:      [80, 80, 80],
    light:    [140, 140, 140],
    vlight:   [210, 210, 210],
    bg:       [247, 245, 242],
    bgBlue:   [239, 246, 255],
    green:    [21, 128, 61],
    greenBg:  [240, 253, 244],
    blueDark: [30, 58, 95],
    rule:     [220, 220, 215],
  };

  let y = 0; // current y cursor

  /* ── Helper: add page with header/footer ── */
  const addPage = () => {
    doc.addPage();
    y = 22;
    // thin top rule
    doc.setDrawColor(...C.rule);
    doc.setLineWidth(0.3);
    doc.line(ML, 10, W - MR, 10);
    // running header
    doc.setFont("times", "italic");
    doc.setFontSize(7.5);
    doc.setTextColor(...C.light);
    doc.text(`${patient.name} · ${patient.case_code || ""} · Medicine Long Case`, ML, 8);
    doc.text(`MediSim`, W - MR, 8, { align: "right" });
    addFooter();
  };

  const addFooter = () => {
    doc.setDrawColor(...C.rule);
    doc.setLineWidth(0.3);
    doc.line(ML, H - FOOTER_H, W - MR, H - FOOTER_H);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(...C.light);
    const pageNum = doc.internal.getCurrentPageInfo().pageNumber;
    doc.text(
      `MediSim Clinical Simulation Platform · Educational Use Only`,
      ML, H - FOOTER_H + 5
    );
    doc.text(`Page ${pageNum}`, W - MR, H - FOOTER_H + 5, { align: "right" });
  };

  /* ── Helper: check Y space, add page if needed ── */
  const checkY = (needed = 20) => {
    if (y + needed > H - FOOTER_H - 8) { addPage(); }
  };

  /* ── Helper: write a section heading ── */
  const sectionHeading = (title, num) => {
    checkY(18);
    // number label
    doc.setFont("courier", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...C.light);
    doc.text(num, ML, y);
    // title
    doc.setFont("times", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...C.dark);
    doc.text(title.toUpperCase(), ML + 10, y);
    y += 3;
    // underline rule
    doc.setDrawColor(...C.rule);
    doc.setLineWidth(0.4);
    doc.line(ML, y, W - MR, y);
    y += 5;
  };

  /* ── Helper: write body text with word wrap ── */
  const bodyText = (text, indent = 0) => {
    if (!text) return;
    doc.setFont("times", "normal");
    doc.setFontSize(10.5);
    doc.setTextColor(...C.dark);
    const lines = doc.splitTextToSize(text, TW - indent);
    lines.forEach(line => {
      checkY(6);
      doc.text(line, ML + indent, y);
      y += 5.2;
    });
    y += 2; // paragraph spacing
  };

  /* ── Helper: key-value row ── */
  const kvRow = (key, value, col2x = 55) => {
    checkY(7);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...C.mid);
    doc.text(key.toUpperCase(), ML, y);
    doc.setFont("times", "normal");
    doc.setFontSize(10.5);
    doc.setTextColor(...C.dark);
    const lines = doc.splitTextToSize(value || "—", TW - col2x + ML);
    doc.text(lines, ML + col2x, y);
    y += 5.2 * Math.max(lines.length, 1) + 1;
  };

  /* ═══════════════════════════════════════════════════════════════
     PAGE 1 — COVER
     ═══════════════════════════════════════════════════════════════ */
  y = 30;

  // Institution line
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...C.light);
  doc.text("DEPARTMENT OF GENERAL MEDICINE", W / 2, y, { align: "center" });
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text("MediSim Clinical Simulation Platform", W / 2, y, { align: "center" });
  y += 12;

  // Title box
  doc.setFillColor(...C.bgBlue);
  doc.setDrawColor(...C.vlight);
  doc.roundedRect(ML, y, TW, 24, 3, 3, "FD");
  doc.setFont("times", "bold");
  doc.setFontSize(18);
  doc.setTextColor(...C.blueDark);
  doc.text("MEDICINE LONG CASE SHEET", W / 2, y + 10, { align: "center" });
  doc.setFont("times", "italic");
  doc.setFontSize(10.5);
  doc.setTextColor(...C.mid);
  doc.text(`${patient.specialty?.replace(/_/g," ").toUpperCase()} · ${(patient.difficulty || "").toUpperCase()}`, W / 2, y + 18, { align: "center" });
  y += 34;

  // Horizontal rule
  doc.setDrawColor(...C.rule);
  doc.setLineWidth(0.5);
  doc.line(ML, y, W - MR, y);
  y += 10;

  // Patient identity grid
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...C.mid);
  const idFields = [
    ["NAME",       patient.name || "—"],
    ["AGE / SEX",  `${patient.age || "—"} years / ${patient.sex || "—"}`],
    ["OCCUPATION", patient.occupation || "—"],
    ["CASE CODE",  patient.case_code  || "—"],
    ["SPECIALTY",  (patient.specialty || "—").replace(/_/g," ")],
    ["DIFFICULTY", patient.difficulty || "—"],
  ];
  const colW = TW / 2;
  idFields.forEach((field, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const fx  = ML + col * colW;
    const fy  = y + row * 13;
    // label
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...C.light);
    doc.text(field[0], fx, fy);
    // value
    doc.setFont("times", "normal");
    doc.setFontSize(11);
    doc.setTextColor(...C.dark);
    doc.text(field[1], fx, fy + 5);
  });
  y += Math.ceil(idFields.length / 2) * 13 + 8;

  // Vitals strip
  const vitals = patient.vitals_json || {};
  const vitalsArr = [
    ["HR",   vitals.hr    ? `${vitals.hr} bpm`  : "—"],
    ["BP",   vitals.bp    || "—"],
    ["RR",   vitals.rr    ? `${vitals.rr}/min`  : "—"],
    ["Temp", vitals.temp  ? `${vitals.temp}°C`  : "—"],
    ["SpO₂", vitals.spo2  ? `${vitals.spo2}%`   : "—"],
    ["Wt",   vitals.weight? `${vitals.weight}kg`: "—"],
  ];
  const vColW = TW / vitalsArr.length;
  doc.setFillColor(248, 250, 255);
  doc.setDrawColor(...C.vlight);
  doc.roundedRect(ML, y, TW, 16, 2, 2, "FD");
  vitalsArr.forEach((v, i) => {
    const vx = ML + i * vColW + vColW / 2;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(...C.light);
    doc.text(v[0], vx, y + 5, { align: "center" });
    doc.setFont("times", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(...C.blueDark);
    doc.text(v[1], vx, y + 12, { align: "center" });
  });
  y += 24;

  // Horizontal rule
  doc.setDrawColor(...C.rule);
  doc.setLineWidth(0.4);
  doc.line(ML, y, W - MR, y);
  y += 8;

  // Chief complaint
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...C.mid);
  doc.text("CHIEF COMPLAINT", ML, y);
  y += 5;
  doc.setFont("times", "italic");
  doc.setFontSize(12);
  doc.setTextColor(...C.dark);
  const ccLines = doc.splitTextToSize(`"${patient.chief_complaint}"`, TW);
  ccLines.forEach(line => { doc.text(line, ML, y); y += 6; });
  y += 4;

  addFooter();

  /* ═══════════════════════════════════════════════════════════════
     PAGES 2+ — CLINICAL SECTIONS
     ═══════════════════════════════════════════════════════════════ */
  addPage();

  const clinicalSections = [
    { num: "01", key: "history_presenting",   title: "History of Presenting Illness" },
    { num: "02", key: "past_history",          title: "Past History"                  },
    { num: "03", key: "family_history",        title: "Family History"                },
    { num: "04", key: "personal_history",      title: "Personal History"              },
    { num: "05", key: "general_examination",   title: "General Physical Examination"  },
    { num: "06", key: "systemic_examination",  title: "Systemic Examination"          },
    { num: "07", key: "investigations",        title: "Investigations & Results"      },
    { num: "08", key: "provisional_diagnosis", title: "Provisional Diagnosis"         },
    { num: "09", key: "differential_diagnosis","title": "Differential Diagnosis"      },
  ];

  clinicalSections.forEach(sec => {
    sectionHeading(sec.title, sec.num);
    bodyText(sections[sec.key] || "Not available.");
    checkY(4);
    y += 4;
  });

  /* ── Final diagnosis — special highlighted block ── */
  checkY(28);
  sectionHeading("Final Diagnosis", "10");

  const correctDx = diagnosis?.correct_diagnosis || evaluation?.correct_diagnosis || "See case notes";
  doc.setFillColor(...C.greenBg);
  doc.setDrawColor(...C.green);
  doc.setLineWidth(0.5);
  doc.roundedRect(ML, y, TW, 22, 3, 3, "FD");
  // left accent bar
  doc.setFillColor(...C.green);
  doc.rect(ML, y, 3, 22, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(...C.green);
  doc.text("CONFIRMED DIAGNOSIS", ML + 7, y + 6);
  doc.setFont("times", "bold");
  doc.setFontSize(12);
  doc.setTextColor(21, 128, 61);
  const dxLines = doc.splitTextToSize(correctDx, TW - 12);
  dxLines.forEach((line, i) => { doc.text(line, ML + 7, y + 13 + i * 6); });
  y += 28;

  /* ── Case summary ── */
  checkY(10);
  sectionHeading("Case Summary", "11");
  bodyText(sections.case_summary || "Not available.");

  /* ── Clinical pearls ── */
  const pearls = diagnosis?.clinical_pearls || [];
  if (pearls.length > 0) {
    checkY(16);
    sectionHeading("Clinical Pearls", "12");
    pearls.forEach((pearl, i) => {
      checkY(8);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(...C.blueDark);
      doc.text(`${String(i + 1).padStart(2, "0")}`, ML, y);
      doc.setFont("times", "normal");
      doc.setFontSize(10.5);
      doc.setTextColor(...C.dark);
      const pLines = doc.splitTextToSize(pearl, TW - 8);
      pLines.forEach(line => { doc.text(line, ML + 8, y); y += 5.2; });
      y += 2;
    });
  }

  /* ═══════════════════════════════════════════════════════════════
     LAST PAGE — EVALUATION SCORECARD
     ═══════════════════════════════════════════════════════════════ */
  if (evaluation) {
    addPage();
    sectionHeading("Student Evaluation Scorecard", "13");

    // Grade hero
    const gradeColors = {
      A: [22, 163, 74], B: [101, 163, 13],
      C: [202, 138, 4], D: [234, 88, 12], F: [220, 38, 38],
    };
    const gc = gradeColors[evaluation.grade] || C.mid;
    doc.setFillColor(...gc, 0.1);
    doc.setFillColor(gc[0] + 200 > 255 ? 255 : gc[0] + 200,
                     gc[1] + 200 > 255 ? 255 : gc[1] + 200,
                     gc[2] + 200 > 255 ? 255 : gc[2] + 200);
    doc.setDrawColor(...gc);
    doc.setLineWidth(0.6);
    doc.roundedRect(ML, y, TW, 28, 3, 3, "FD");
    doc.setFont("helvetica", "extrabold");
    doc.setFontSize(36);
    doc.setTextColor(...gc);
    doc.text(evaluation.grade || "—", ML + 14, y + 19);
    doc.setFont("times", "normal");
    doc.setFontSize(11);
    doc.setTextColor(...C.dark);
    doc.text(`${evaluation.score || 0} / 100`, ML + 35, y + 12);
    doc.setFont("times", "italic");
    doc.setFontSize(9.5);
    doc.setTextColor(...C.mid);
    doc.text(
      evaluation.correct ? "✓ Correct primary diagnosis" : "✗ Incorrect primary diagnosis",
      ML + 35, y + 20
    );
    y += 36;

    // Score breakdown table
    if (window.jspdf?.jsPDF && doc.autoTable) {
      doc.autoTable({
        startY: y,
        margin: { left: ML, right: MR },
        head: [["Component", "Score", "Max", "Percentage"]],
        body: [
          ["History Taking",  evaluation.history_score       || 0, 25, `${Math.round(((evaluation.history_score||0)/25)*100)}%`],
          ["Examination",     evaluation.exam_score          || 0, 25, `${Math.round(((evaluation.exam_score||0)/25)*100)}%`],
          ["Investigations",  evaluation.investigation_score || 0, 25, `${Math.round(((evaluation.investigation_score||0)/25)*100)}%`],
          ["Diagnosis",       evaluation.diagnosis_score     || 0, 25, `${Math.round(((evaluation.diagnosis_score||0)/25)*100)}%`],
          ["TOTAL",           evaluation.score               || 0, 100, `${evaluation.score || 0}%`],
        ],
        styles: {
          font: "times", fontSize: 10, cellPadding: 3,
          textColor: C.dark,
        },
        headStyles: {
          fillColor: C.blueDark, textColor: [255, 255, 255],
          fontStyle: "bold", fontSize: 9,
        },
        footStyles: { fontStyle: "bold" },
        alternateRowStyles: { fillColor: [248, 250, 255] },
        didParseCell: (data) => {
          if (data.row.index === 4) {
            data.cell.styles.fontStyle = "bold";
            data.cell.styles.fillColor = [240, 253, 244];
          }
        },
      });
      y = doc.lastAutoTable.finalY + 10;
    } else {
      // Fallback without autotable
      const scoreRows = [
        ["History Taking",  evaluation.history_score       || 0, 25],
        ["Examination",     evaluation.exam_score          || 0, 25],
        ["Investigations",  evaluation.investigation_score || 0, 25],
        ["Diagnosis",       evaluation.diagnosis_score     || 0, 25],
      ];
      scoreRows.forEach(row => {
        checkY(8);
        doc.setFont("times", "normal");
        doc.setFontSize(10.5);
        doc.setTextColor(...C.dark);
        doc.text(row[0], ML, y);
        doc.text(`${row[1]} / ${row[2]}`, W - MR, y, { align: "right" });
        y += 6;
      });
      y += 4;
    }

    // Diagnosis feedback
    if (evaluation.diagnosis_feedback) {
      checkY(16);
      sectionHeading("Diagnosis Feedback", "");
      bodyText(evaluation.diagnosis_feedback);
    }

    // Strengths
    if (evaluation.strengths?.length) {
      checkY(16);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(22, 163, 74);
      doc.text("STRENGTHS", ML, y); y += 5;
      evaluation.strengths.forEach(s => {
        checkY(7);
        doc.setFont("times", "normal");
        doc.setFontSize(10.5);
        doc.setTextColor(...C.dark);
        const ls = doc.splitTextToSize(`• ${s}`, TW - 4);
        ls.forEach(l => { doc.text(l, ML + 4, y); y += 5.2; });
      });
      y += 4;
    }

    // Missed clues
    if (evaluation.missed_clues?.length) {
      checkY(16);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(220, 38, 38);
      doc.text("MISSED CLUES", ML, y); y += 5;
      evaluation.missed_clues.forEach(s => {
        checkY(7);
        doc.setFont("times", "normal");
        doc.setFontSize(10.5);
        doc.setTextColor(...C.dark);
        const ls = doc.splitTextToSize(`• ${s}`, TW - 4);
        ls.forEach(l => { doc.text(l, ML + 4, y); y += 5.2; });
      });
      y += 4;
    }

    // Learning points
    if (evaluation.learning_points?.length) {
      checkY(16);
      sectionHeading("Learning Points", "");
      evaluation.learning_points.forEach((lp, i) => {
        checkY(8);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(...C.blueDark);
        doc.text(`${String(i + 1).padStart(2, "0")}`, ML, y);
        doc.setFont("times", "normal");
        doc.setFontSize(10.5);
        doc.setTextColor(...C.dark);
        const ls = doc.splitTextToSize(lp, TW - 8);
        ls.forEach(l => { doc.text(l, ML + 8, y); y += 5.2; });
        y += 2;
      });
    }

    // Management
    if (evaluation.management || diagnosis?.management) {
      checkY(16);
      sectionHeading("Management", "");
      bodyText(evaluation.management || diagnosis?.management);
    }
  }

  /* ── Save ── */
  const safeName = (patient.name || "patient").replace(/[^a-zA-Z0-9]/g, "_");
  doc.save(`MediSim_LongCase_${safeName}_${patient.case_code || "case"}.pdf`);
}


/* ═══════════════════════════════════════════════════════════════════
   CaseStudyWriter — MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════════ */
function CaseStudyWriter({ patient, evaluation, studentDiagnosis, onClose }) {
  const [sections,    setSections]    = useState(null);
  const [generating,  setGenerating]  = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error,       setError]       = useState(null);
  const [findings,    setFindings]    = useState([]);
  const [diagnosis,   setDiagnosis]   = useState(null);
  const [transcript,  setTranscript]  = useState("");
 
  useEffect(() => {
    async function loadAndGenerate() {
      try {
        const { data: fData } = await supabase
          .from("patient_findings").select("*")
          .eq("patient_id", patient.id).order("sort_order");
        setFindings(fData || []);
 
        const { data: dxData } = await supabase
          .from("patient_diagnosis").select("*")
          .eq("patient_id", patient.id).single();
        setDiagnosis(dxData || null);
 
        let txText = "";
        if (evaluation?.session_id) {
          const { data: turns } = await supabase
            .from("conversation_turns").select("role, content, turn_number")
            .eq("session_id", evaluation.session_id).order("turn_number");
          if (turns?.length) {
            txText = turns
              .map(t => `${t.role === "user" ? "Student" : "Patient"}: ${t.content}`)
              .join("\n");
          }
        }
        setTranscript(txText);
 
        const generated = await generateCaseStudySections(
  patient, evaluation, fData || [], dxData || null, txText, notes
);
        setSections(generated);
      } catch (err) {
        console.error("CaseStudyWriter error:", err);
        setError(err.message);
      } finally {
        setGenerating(false);
      }
    }
    loadAndGenerate();
  }, []);
 
  const handleDownloadPDF = async () => {
    if (!sections) return;
    setDownloading(true);
    try {
      await downloadCasePDF(patient, sections, evaluation, diagnosis);
    } catch (err) {
      console.error("PDF error:", err);
      alert("PDF generation failed: " + err.message);
    } finally {
      setDownloading(false);
    }
  };
 
  const gradeColor = {
    A: "var(--vital)", B: "#65a30d",
    C: "var(--amber)", D: "var(--blood)", F: "var(--blood)",
  };
 
  const identificationText =
    `Name: ${patient?.name || "—"}\n` +
    `Age: ${patient?.age || "—"} years\n` +
    `Sex: ${patient?.sex || "—"}\n` +
    `Occupation: ${patient?.occupation || "—"}\n` +
    `Case Code: ${patient?.case_code || "—"}\n` +
    `Specialty: ${(patient?.specialty || "—").replace(/_/g, " ")}\n` +
    `Difficulty: ${patient?.difficulty || "—"}`;
 
  const vitals = patient?.vitals_json || {};
  const vitalsText =
    `Heart Rate: ${vitals.hr || "—"} bpm  |  ` +
    `Blood Pressure: ${vitals.bp || "—"} mmHg  |  ` +
    `Respiratory Rate: ${vitals.rr || "—"}/min  |  ` +
    `Temperature: ${vitals.temp || "—"}°C  |  ` +
    `SpO₂: ${vitals.spo2 || "—"}%  |  ` +
    `Weight: ${vitals.weight || "—"} kg`;
 
  const sectionDefs = [
    { id: "identification",        label: "Identification Data",            source: "auto",    span: 2 },
    { id: "chief_complaints",      label: "Chief Complaints",               source: "auto",    span: 2 },
    { id: "vitals_section",        label: "Vital Signs",                    source: "auto",    span: 2 },
    { id: "history_presenting",    label: "History of Presenting Illness",  source: "ai",      span: 2 },
    { id: "past_history",          label: "Past History",                   source: "ai",      span: 1 },
    { id: "family_history",        label: "Family History",                 source: "ai",      span: 1 },
    { id: "personal_history",      label: "Personal History",               source: "ai",      span: 2 },
    { id: "general_examination",   label: "General Physical Examination",   source: "ai",      span: 2 },
    { id: "systemic_examination",  label: "Systemic Examination",           source: "ai",      span: 2 },
    { id: "investigations",        label: "Investigations & Results",       source: "ai",      span: 2 },
    { id: "provisional_diagnosis", label: "Provisional Diagnosis",          source: "ai",      span: 1 },
    { id: "differential_diagnosis","label": "Differential Diagnosis",       source: "ai",      span: 1 },
    { id: "final_diagnosis",       label: "Final Diagnosis",                source: "correct", span: 2 },
    { id: "case_summary",          label: "Case Summary",                   source: "ai",      span: 2 },
  ];
 
  const getSectionContent = (sec) => {
    if (sec.id === "identification")   return identificationText;
    if (sec.id === "chief_complaints") return patient?.chief_complaint || "—";
    if (sec.id === "vitals_section")   return vitalsText;
    if (sec.id === "final_diagnosis")  return diagnosis?.correct_diagnosis || evaluation?.correct_diagnosis || studentDiagnosis || "—";
    return sections?.[sec.id] || null;
  };
 
  const SkeletonLines = ({ n = 4 }) => (
    <div style={{ paddingTop: 4 }}>
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="csw-skeleton" style={{ width: i === n - 1 ? "62%" : "100%" }}/>
      ))}
    </div>
  );
 
  return (
    <div className="csw-root">
 
      {/* Header */}
      <div className="csw-header">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Logo size="sm"/>
          <span style={{
            fontFamily: "var(--mono)", fontSize: 10,
            color: "var(--bone-3)", letterSpacing: "0.1em",
          }}>
            LONG CASE SHEET — {patient?.name?.toUpperCase()}
          </span>
          {generating && (
            <span style={{
              display: "flex", alignItems: "center", gap: 6,
              fontFamily: "var(--mono)", fontSize: 9,
              color: "var(--blood)", letterSpacing: "0.08em",
            }}>
              <Spinner size={10} color="var(--blood)"/>
              AI generating…
            </span>
          )}
        </div>
 
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {evaluation && (
            <div className="csw-score-strip">
              <span style={{
                fontFamily: "var(--sans)", fontSize: 22, fontWeight: 700,
                color: gradeColor[evaluation.grade] || "var(--vital)",
                lineHeight: 1,
              }}>
                {evaluation.grade || "—"}
              </span>
              <div>
                <div style={{
                  fontFamily: "var(--mono)", fontSize: 12,
                  color: "var(--bone)", fontWeight: 600,
                }}>
                  {evaluation.score || 0}
                  <span style={{ fontSize: 9, color: "var(--bone-3)" }}>/100</span>
                </div>
                <div style={{
                  fontFamily: "var(--mono)", fontSize: 8,
                  color: "var(--bone-3)", letterSpacing: "0.08em",
                }}>
                  SCORE
                </div>
              </div>
            </div>
          )}
 
          <button className="btn btn-primary" onClick={handleDownloadPDF}
            disabled={generating || downloading || !!error}
            style={{ gap: 6 }}>
            {downloading
              ? <><Spinner size={12} color="#fff"/> Building PDF…</>
              : <>⬇ Download PDF</>}
          </button>
          <button className="btn btn-sm" onClick={onClose}>✕ Close</button>
        </div>
      </div>
 
      {/* Body */}
      <div className="csw-body">
        <div className="csw-inner">
 
          {/* ✅ FIX Step 14a: error div uses blood-dim not red-dim */}
          {error && (
            <div style={{
              padding: "16px 20px", marginBottom: 24,
              background: "var(--blood-dim)",
              border: "1px solid var(--blood)",
              borderRadius: "var(--r-md)",
              fontFamily: "var(--sans)", fontSize: 12,
              color: "var(--blood)", lineHeight: 1.7,
            }}>
              <strong>Generation error:</strong> {error}
              <br/>
              <span style={{ fontWeight: 300 }}>
                You can still download a partial PDF with the available data.
              </span>
            </div>
          )}
 
          <div className="csw-cover">
            <div className="csw-cover-title">Medicine Long Case Sheet</div>
            <div className="csw-cover-sub">
              {patient?.case_code} · {(patient?.specialty || "").replace(/_/g, " ")} · MediSim Clinical Simulation
            </div>
          </div>
 
          <div className="csw-dx-hero">
            <div className="csw-dx-hero-label">✓ Confirmed Final Diagnosis</div>
            <div className="csw-dx-hero-text">
              {diagnosis?.correct_diagnosis || evaluation?.correct_diagnosis || "Loading…"}
            </div>
          </div>
 
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
            {sectionDefs.map(sec => {
              const content   = getSectionContent(sec);
              const isAI      = sec.source === "ai";
              const isCorrect = sec.source === "correct";
              const isLoading = isAI && generating;
              const isFinalDx = sec.id === "final_diagnosis";
 
              const badgeStyle = isCorrect
                ? { background: "var(--vital-dim)", color: "var(--vital)", border: "1px solid var(--vital)" }
                : isAI
                ? { background: "var(--blood-dim)", color: "var(--blood)", border: "1px solid var(--blood)" }
                : { background: "var(--ground-4)",  color: "var(--bone-3)", border: "1px solid var(--bone-5)" };
 
              const badgeLabel = isCorrect ? "Verified" : isAI ? "AI Generated" : "System";
 
              return (
                <div key={sec.id} className="csw-section" style={{ gridColumn: `span ${sec.span}` }}>
                  <div className="csw-section-head">
                    <div className="csw-section-label">{sec.label}</div>
                    <span className="csw-section-badge" style={badgeStyle}>{badgeLabel}</span>
                  </div>
                  <div className="csw-section-body">
                    {isLoading ? (
                      <SkeletonLines n={sec.span === 2 ? 5 : 3}/>
                    ) : isFinalDx ? (
                      <div style={{
                        fontFamily: "var(--serif)", fontStyle: "italic",
                        fontSize: 15, color: "var(--vital)", lineHeight: 1.6,
                      }}>
                        {content}
                      </div>
                    ) : (
                      <div className="csw-section-text">
                        {content || (
                          <span style={{ color: "var(--bone-4)", fontStyle: "italic" }}>
                            Not available
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
 
          {/* Clinical pearls */}
          {diagnosis?.clinical_pearls?.length > 0 && (
            <div className="csw-section" style={{ marginTop: 18 }}>
              <div className="csw-section-head">
                <div className="csw-section-label">Clinical Pearls</div>
                <span className="csw-section-badge" style={{
                  background: "var(--amber-dim)", color: "var(--amber)",
                  border: "1px solid var(--amber)",
                }}>
                  Key Learning
                </span>
              </div>
              <div className="csw-section-body">
                {diagnosis.clinical_pearls.map((pearl, i) => (
                  <div key={i} style={{
                    display: "flex", gap: 12, padding: "10px 0",
                    borderBottom: i < diagnosis.clinical_pearls.length - 1
                      ? "1px solid var(--bone-5)" : "none",
                  }}>
                    <span style={{
                      fontFamily: "var(--mono)", fontSize: 10,
                      color: "var(--amber)", flexShrink: 0, marginTop: 1, fontWeight: 600,
                    }}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="csw-section-text" style={{ margin: 0 }}>{pearl}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
 
          {/* Evaluation scorecard */}
          {evaluation && (
            <div className="csw-section" style={{ marginTop: 18 }}>
              <div className="csw-section-head">
                <div className="csw-section-label">Evaluation Scorecard</div>
                <span className="csw-section-badge" style={{
                  background: "var(--ground-4)", color: "var(--bone-3)",
                  border: "1px solid var(--bone-5)",
                }}>
                  Your Performance
                </span>
              </div>
              <div className="csw-section-body">
                {[
                  { label: "History Taking",  score: evaluation.history_score,       max: 25, color: "var(--bone)"   },
                  { label: "Examination",     score: evaluation.exam_score,          max: 25, color: "var(--vital)"  },
                  { label: "Investigations",  score: evaluation.investigation_score, max: 25, color: "var(--amber)"  },
                  { label: "Diagnosis",       score: evaluation.diagnosis_score,     max: 25, color: "var(--blood)"  },
                ].map(({ label, score, max, color }) => {
                  const pct = Math.round(((score || 0) / max) * 100);
                  return (
                    <div key={label} style={{ marginBottom: 12 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                        <span style={{ fontFamily: "var(--sans)", fontSize: 12, color: "var(--bone-2)" }}>{label}</span>
                        <span style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--bone)" }}>{score || 0}/{max}</span>
                      </div>
                      {/* ✅ FIX Step 14b: track uses ground-4 not bg3 */}
                      <div style={{ height: 4, background: "var(--ground-4)", borderRadius: 4, overflow: "hidden" }}>
                        <div style={{
                          height: "100%", width: `${pct}%`,
                          background: color, borderRadius: 4, transition: "width 1s ease",
                        }}/>
                      </div>
                    </div>
                  );
                })}
 
                {evaluation.diagnosis_feedback && (
                  <div style={{
                    marginTop: 16, padding: "12px 16px",
                    background: "var(--amber-dim)",
                    borderLeft: "3px solid var(--amber)",
                    borderRadius: "0 var(--r-sm) var(--r-sm) 0",
                  }}>
                    <div style={{
                      fontFamily: "var(--mono)", fontSize: 9,
                      color: "var(--amber)", letterSpacing: "0.1em", marginBottom: 6,
                    }}>
                      FEEDBACK
                    </div>
                    <div className="csw-section-text" style={{ margin: 0 }}>
                      {evaluation.diagnosis_feedback}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
 
          {/* ✅ FIX Step 14c: Download CTA uses ground-3 and bone-5 */}
          <div style={{
            marginTop: 36, padding: "28px 32px",
            border: "1px solid var(--bone-5)",
            borderRadius: "var(--r-lg)",
            background: "var(--ground-3)",
            display: "flex", alignItems: "center",
            justifyContent: "space-between", gap: 20,
          }}>
            <div>
              <div style={{
                fontFamily: "var(--condensed)", fontWeight: 700, fontSize: 16,
                color: "var(--bone)", marginBottom: 4,
                letterSpacing: "-0.02em", textTransform: "uppercase",
              }}>
                Download your Long Case Sheet
              </div>
              <div style={{
                fontFamily: "var(--sans)", fontSize: 12,
                color: "var(--bone-3)", lineHeight: 1.6,
              }}>
                Complete A4 PDF with all sections, vitals, examination findings,
                investigations, diagnosis, clinical pearls, and your evaluation scorecard.
              </div>
            </div>
            <button className="btn btn-primary btn-lg" onClick={handleDownloadPDF}
              disabled={generating || downloading || !!error}
              style={{ flexShrink: 0, gap: 8 }}>
              {downloading
                ? <><Spinner size={14} color="#fff"/> Building…</>
                : generating
                ? <><Spinner size={14} color="#fff"/> AI generating…</>
                : <>⬇ Download PDF</>}
            </button>
          </div>
 
        </div>
      </div>
    </div>
  );
} 

/* ═══════════════════════════════════════════════════════════════════════
   FLOW STAGES
═══════════════════════════════════════════════════════════════════════ */
const FLOW_STAGES = [
  { id:"chief_complaint",       label:"Chief Complaint",   icon:"💬" },
  { id:"history_taking",        label:"History",           icon:"📋" },
  { id:"general_examination",   label:"General Exam",      icon:"🔍" },
  { id:"head_to_toe",           label:"Head-to-Toe",       icon:"🫀" },
  { id:"systemic_examination",  label:"Systemic Exam",     icon:"🩺" },
  { id:"investigations",        label:"Investigations",    icon:"🧪" },
  { id:"provisional_diagnosis", label:"Provisional Dx",    icon:"💡" },
  { id:"differential",          label:"Differential Dx",   icon:"⚖️" },
  { id:"final_diagnosis",       label:"Final Diagnosis",   icon:"✅" },
];

/* ═══════════════════════════════════════════════════════════════════════
   CHAT BUBBLE
═══════════════════════════════════════════════════════════════════════ */
/*
corresponding structure


*/

function ChatBubble({ msg, patient }) {
  const isPatient = msg.role === "assistant";
  const isSystem  = msg.role === "system";

  if (isSystem) return (
    <div style={{ margin:"6px 0", padding:"8px 14px", borderRadius:6, background:"var(--red-dim)", border:"1px solid var(--red)30",
      fontFamily:"var(--mono)", fontSize:11, color:"var(--red)", textAlign:"center" }}>
      {msg.content}
    </div>
  );

  return (
    <div className="fade-in" style={{ display:"flex", justifyContent:isPatient?"flex-start":"flex-end", marginBottom:14, gap:8, alignItems:"flex-end" }}>
      {isPatient && (
        <div style={{ width:28, height:28, borderRadius:"50%", background:"var(--surface)", border:"1px solid var(--border2)",
          flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center",
          fontFamily:"var(--sans)", fontSize:11, fontWeight:600, color:"var(--accent)" }}>
          {patient?.name?.[0]||"P"}
        </div>
      )}
      <div style={{ maxWidth:"72%",
        background: isPatient ? "var(--surface)" : "linear-gradient(135deg, var(--accent) 0%, #2563eb 0%)",
        border: isPatient ? "1px solid var(--border2)" : "none",
        borderRadius: isPatient ? "4px 12px 12px 12px" : "12px 4px 12px 12px",
        padding:"10px 14px", boxShadow:"0 2px 12px rgba(0,0,0,0.3)" }}>
        {isPatient && (
          <div style={{ fontFamily:"var(--mono)", fontSize:9, color:"var(--text3)", marginBottom:4, letterSpacing:"0.08em" }}>
            {patient?.name}
          </div>
        )}
        <div style={{ fontFamily:isPatient?"var(--serif)":"var(--sans)", fontStyle:isPatient?"italic":"normal",
          fontSize:13.5, lineHeight:1.7, color:"#1A1A1A" }}> 
          {msg.content}
        </div>
      </div>
    </div>
  );
}

function TypingBubble({ patient }) {
  return (
    <div style={{ display:"flex", alignItems:"flex-end", gap:8, marginBottom:14 }}>
      <div style={{ width:28, height:28, borderRadius:"50%", background:"var(--surface)", border:"1px solid var(--border2)",
        flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"var(--sans)", fontSize:11, color:"var(--accent)" }}>
        {patient?.name?.[0]||"P"}
      </div>
      <div style={{ background:"var(--surface)", border:"1px solid var(--border2)", borderRadius:"4px 12px 12px 12px",
        padding:"12px 16px", display:"flex", gap:4, alignItems:"center", boxShadow:"0 2px 12px rgba(0,0,0,0.3)" }}>
        {[0,1,2].map(i => (
          <div key={i} style={{ width:5, height:5, borderRadius:"50%", background:"var(--accent)",
            animation:`typingDot 1.4s ease-in-out ${i*0.18}s infinite` }}/>
        ))}
      </div>
    </div>
  );
}

function getStageChips(stage) {
  const chips = {
    chief_complaint:      ["How long has this been going on?","When did it start?","Is it getting worse?","On a scale of 1-10, how bad is it?"],
   history_taking: [
  "Describe the pain in your own words","Any fever or chills?",
  "Any nausea or vomiting?","Any weight loss?",
  "Any shortness of breath?","Any swelling in the legs?","Any yellowish eyes?","Any itching?",
  "Have you had any previous illnesses?","Any hospitalizations before?","Any surgeries?","Any known allergies?",
  "Do you drink alcohol?","Do you smoke?","What do you normally eat?","Any recent travel?",
  "Does anyone in your family have a similar illness?","Any hereditary conditions in the family?",
],
    associated_symptoms:  ["Any shortness of breath?","Any swelling in the legs?","Any yellowish eyes?","Any itching?"],
    past_history:         ["Have you had any previous illnesses?","Any hospitalizations before?","Any surgeries?","Any known allergies?"],
    personal_history:     ["Do you drink alcohol?","Do you smoke?","What do you normally eat?","Any recent travel?"],
    family_history:       ["Does anyone in your family have a similar illness?","Any hereditary conditions in the family?"],
    general_examination:  ["Examine for pallor","Check for jaundice","Look for clubbing","Check for edema"],
    head_to_toe:          ["Inspect the eyes","Examine the hands and nails","Look at the abdomen","Check feet for swelling"],
    systemic_examination: ["Inspect the abdomen","Percuss for shifting dullness","Palpate for hepatosplenomegaly","Auscultate the chest"],
    investigations:       ["Order LFT","Order CBC","Order USG Abdomen","Order PT/INR","Order chest X-ray","Order ECG"],
    provisional_diagnosis:["State your provisional diagnosis"],
    differential:         ["List your differential diagnoses"],
    final_diagnosis:      ["Confirm your final diagnosis"],
  };
  return chips[stage] || [];
}

/* ═══════════════════════════════════════════════════════════════════════
   RIGHT PANEL — Vitals / Findings / Labs
═══════════════════════════════════════════════════════════════════════ */
function VitalsPanel({ vitals }) {
  const rows = [
    { label:"Heart Rate",      value: vitals.hr    ? `${vitals.hr} bpm` : "96 bpm",   accent:"var(--red)",    icon:"♥" },
    { label:"Blood Pressure",  value: vitals.bp    || "100/60 mmHg",                   accent:"var(--accent)", icon:"⊕" },
    { label:"Resp Rate",       value: vitals.rr    ? `${vitals.rr}/min` : "22/min",    accent:"var(--green)",  icon:"~" },
    { label:"Temperature",     value: vitals.temp  ? `${vitals.temp}°C` : "Afebrile", accent:"var(--amber)",  icon:"◈" },
    { label:"SpO₂",            value: vitals.spo2  ? `${vitals.spo2}%` : "98%",       accent:"var(--green)",  icon:"○" },
    { label:"Weight",          value: vitals.weight? `${vitals.weight}kg` : "—",       accent:"var(--text3)",  icon:"▣" },
  ];
  return (
    <div>
      <div style={{ fontFamily:"var(--mono)", fontSize:9, color:"var(--text3)", letterSpacing:"0.1em", marginBottom:10 }}>VITALS</div>
      <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
        {rows.map(r => (
          <div key={r.label} style={{ display:"flex", justifyContent:"space-between", alignItems:"center",
            padding:"8px 12px", background:"var(--bg3)", borderRadius:6, borderLeft:`3px solid ${r.accent}30` }}>
            <span style={{ fontFamily:"var(--mono)", fontSize:9, color:"var(--text3)" }}>{r.label.toUpperCase()}</span>
            <span style={{ fontFamily:"var(--mono)", fontSize:12, color:r.accent }}>{r.value}</span>
          </div>
        ))}
      </div>
      {/* ECG strip */}
      <div style={{ marginTop:14, background:"var(--bg2)", borderRadius:8, padding:10, border:"1px solid var(--border)" }}>
        <div style={{ fontFamily:"var(--mono)", fontSize:8, color:"var(--text3)", letterSpacing:"0.1em", marginBottom:6 }}>RHYTHM</div>
        <svg viewBox="0 0 280 40" width="100%" height="30">
          <path d="M0,20 L20,20 L24,20 L27,8 L30,32 L33,4 L36,36 L39,20 L60,20 L100,20 L104,8 L107,32 L110,4 L113,36 L116,20 L136,20 L176,20 L180,8 L183,32 L186,4 L189,36 L192,20 L220,20 L260,20"
            fill="none" stroke="var(--green)" strokeWidth="1.2" strokeLinecap="round"
            strokeDasharray="500" style={{ animation:"ecg 2.5s linear infinite" }}/>
        </svg>
      </div>
    </div>
  );
}

function FindingsPanel({ findings, assets }) {
  const grouped = {};
  (findings||[]).forEach(f => {
    const k = f.examination_type||"General";
    if (!grouped[k]) grouped[k] = [];
    grouped[k].push(f);
  });
  return (
    <div>
      <div style={{ fontFamily:"var(--mono)", fontSize:9, color:"var(--text3)", letterSpacing:"0.1em", marginBottom:10 }}>FINDINGS</div>
      {Object.keys(grouped).length === 0 ? (
        <div style={{ fontFamily:"var(--sans)", fontSize:11, color:"var(--text3)", textAlign:"center", padding:20, fontStyle:"italic" }}>
          Perform examination to record findings
        </div>
      ) : (
        Object.entries(grouped).map(([type,items]) => (
          <div key={type} style={{ marginBottom:12 }}>
            <div style={{ fontFamily:"var(--mono)", fontSize:8, color:"var(--accent)", letterSpacing:"0.08em", marginBottom:6 }}>
              {type.replace(/_/g," ").toUpperCase()}
            </div>
            {items.map(f => (
              <div key={f.id} style={{ padding:"6px 10px", marginBottom:4, borderRadius:6, background:"var(--bg3)",
                borderLeft:`3px solid ${f.is_positive?"var(--red)":"var(--green)"}30` }}>
                <div style={{ display:"flex", justifyContent:"space-between" }}>
                  <span style={{ fontFamily:"var(--sans)", fontSize:11, color:"var(--text2)" }}>{f.finding_name}</span>
                  <span style={{ fontFamily:"var(--mono)", fontSize:9, color:f.is_positive?"var(--red)":"var(--green)" }}>
                    {f.is_positive?"+ve":"−ve"}
                  </span>
                </div>
                {f.description && (
                  <div style={{ fontFamily:"var(--sans)", fontSize:10, color:"var(--text3)", marginTop:2 }}>{f.description}</div>
                )}
              </div>
            ))}
          </div>
        ))
      )}
    </div>
  );
}

function AssetsPanel({ assets, label }) {
  const [modalImg, setModalImg] = useState(null);
  if (!assets?.length) return (
    <div style={{ textAlign:"center", padding:24 }}>
      <div style={{ fontSize:24, marginBottom:6 }}>🔬</div>
      <div style={{ fontFamily:"var(--sans)", fontSize:11, color:"var(--text3)" }}>No {label} available</div>
    </div>
  );
  return (
    <div>
      <div style={{ fontFamily:"var(--mono)", fontSize:9, color:"var(--text3)", letterSpacing:"0.1em", marginBottom:10 }}>{label.toUpperCase()}</div>
      {assets.map(a => {
        const { data } = supabase.storage.from("patient-assets").getPublicUrl(a.storage_path);
        const url = data?.publicUrl;
        return (
          <div key={a.id} style={{ marginBottom:10 }}>
            <div style={{ fontFamily:"var(--mono)", fontSize:9, color:"var(--accent)", marginBottom:4 }}>{a.label}</div>
            <img src={url} alt={a.label} style={{ width:"100%", borderRadius:6, cursor:"zoom-in", border:"1px solid var(--border)", maxHeight:160, objectFit:"contain", background:"var(--bg)" }}
              onClick={() => setModalImg({ url, title:a.label, show:true })}/>
          </div>
        );
      })}
      {modalImg?.show && <ImageZoomModal src={modalImg.url} title={modalImg.title} onClose={() => setModalImg(m => ({...m, show:false}))}/>}
    </div>
  );
}
/**
 * ═══════════════════════════════════════════════════════════════════
 *  MEDISIM — SimulationView REPLACEMENT
 *  Drop-in replacement for SimulationView + its direct sub-components.
 *  Paste this file's contents into App.jsx, replacing everything from
 *  "function SimulationView" through the end of "function AssetsPanel".
 *
 *  Also replace the GlobalStyle <style> block with the new one at the
 *  bottom of this file (merge into existing GlobalStyle).
 * ═══════════════════════════════════════════════════════════════════
 */

/* ─── Extra CSS to ADD inside GlobalStyle ─────────────────────────
   Append these rules to the existing <style> string in GlobalStyle()
   ──────────────────────────────────────────────────────────────────*/


/* ══════════════════════════════════════════════════════════════════
   1.  FLOW STAGES (unchanged data, used in both popups)
══════════════════════════════════════════════════════════════════ */


const EXAM_STAGES = new Set([
  "general_examination","head_to_toe","systemic_examination",
  "investigations","provisional_diagnosis","differential","final_diagnosis"
]);

/* ══════════════════════════════════════════════════════════════════
   2.  STAGE DROPDOWN POPUP  (Apple App-Library style)
══════════════════════════════════════════════════════════════════ */
function StageDropdown({ stage, stageIdx, onSelectStage, onClose, anchorRef }) {
  const popupRef = useRef(null);

  /* close on outside click */
  useEffect(() => {
    function handler(e) {
      if (popupRef.current && !popupRef.current.contains(e.target) &&
          anchorRef.current && !anchorRef.current.contains(e.target)) {
        onClose();
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose, anchorRef]);

  /* Group stages into sections like Apple's App Library */
  const sections = [
    { label:"History", ids:["chief_complaint","history_taking"] },
    { label:"Examination",    ids:["general_examination","head_to_toe","systemic_examination"] },
    { label:"Workup",         ids:["investigations"] },
    { label:"Diagnosis",      ids:["provisional_diagnosis","differential","final_diagnosis"] },
  ];

  return (
    <div
      ref={popupRef}
      className="apple-popup popup-entering"
      style={{ top: 58, left: 12, width: 300 }}
    >
      {/* Search-like header */}
      <div style={{
        padding: "14px 16px 10px",
        display: "flex", alignItems: "center", gap: 10,
        borderBottom: "1px solid rgba(0,0,0,0.07)",
      }}>
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ opacity:0.4, flexShrink:0 }}>
          <circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1.4"/>
          <line x1="10" y1="10" x2="13" y2="13" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
        </svg>
        <span style={{
          fontFamily:"var(--sans)", fontSize:13, color:"var(--text2)", fontWeight:300,
          flex:1, letterSpacing:"0.01em"
        }}>
          Clinical stages
        </span>
        <span style={{
          fontFamily:"var(--mono)", fontSize:9, color:"var(--text3)",
          background:"rgba(0,0,0,0.06)", padding:"2px 7px", borderRadius:6,
        }}>
          {stageIdx + 1} / {FLOW_STAGES.length}
        </span>
      </div>

      {/* Sections */}
      <div className="popup-scroll" style={{ maxHeight: 420, overflowY:"auto", padding:"8px 0 10px" }}>
        {sections.map((sec, si) => (
          <div key={sec.label}>
            {/* Section header — small caps like App Library */}
            <div style={{
              padding: "8px 18px 4px",
              fontFamily: "var(--sans)", fontSize: 10, fontWeight:600,
              color: "var(--text3)", letterSpacing:"0.04em",
            }}>
              {sec.label}
            </div>

            {sec.ids.map(id => {
              const s     = FLOW_STAGES.find(f => f.id === id);
              const idx   = FLOW_STAGES.findIndex(f => f.id === id);
              const done  = idx < stageIdx;
              const active= id === stage;
              return (
                <div
                  key={id}
                  className={`popup-row ${active ? "active" : ""}`}
                  onClick={() => { onSelectStage(id); onClose(); }}
                >
                  {/* Icon circle — like App Library icons */}
                  <div style={{
                    width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                    background: active
                      ? "rgba(0,122,255,0.12)"
                      : done
                        ? "rgba(52,199,89,0.10)"
                        : "rgba(0,0,0,0.05)",
                    display:"flex", alignItems:"center", justifyContent:"center",
                    fontSize: 16,
                    border: active ? "1px solid rgba(0,122,255,0.25)" : "1px solid transparent",
                  }}>
                    {s.icon}
                  </div>

                  {/* Label */}
                  <div style={{ flex:1 }}>
                    <div style={{
                      fontFamily:"var(--sans)", fontSize:13, fontWeight: active ? 500 : 400,
                      color: active ? "#007aff" : done ? "var(--text3)" : "var(--text)",
                      textDecoration: done ? "line-through" : "none",
                    }}>
                      {s.label}
                    </div>
                    {active && (
                      <div style={{ fontFamily:"var(--mono)", fontSize:9, color:"#007aff", letterSpacing:"0.06em", marginTop:1 }}>
                        CURRENT
                      </div>
                    )}
                  </div>

                  {/* Status dot */}
                  <div className={`stage-dot ${done?"done":active?"active":"upcoming"}`}/>
                </div>
              );
            })}

            {si < sections.length - 1 && <div className="popup-divider" style={{ margin:"6px 14px" }}/>}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   3.  VITALS POPUP  (Apple frosted panel — right side)
══════════════════════════════════════════════════════════════════ */
// function VitalsPopup({ patient, findings, assets, onClose, anchorRef }) {
//   const [activeTab, setActiveTab] = useState("vitals");
//   const popupRef  = useRef(null);

//   const reportAssets = (assets||[]).filter(a => ["blood_report","lft","cbc","kft","lab_report"].includes(a.asset_type));
//   const radioAssets  = (assets||[]).filter(a => ["xray","ct","mri","radiology","ultrasound"].includes(a.asset_type));
//   const ecgAssets    = (assets||[]).filter(a => a.asset_type === "ecg");
//   const examAssets   = (assets||[]).filter(a => ["head_to_toe","finding_image","skin_finding","clinical_photo"].includes(a.asset_type));

//   useEffect(() => {
//     function handler(e) {
//       if (popupRef.current  && !popupRef.current.contains(e.target) &&
//           anchorRef?.current && !anchorRef.current.contains(e.target)) {
//         onClose();
//       }
//     }
//     document.addEventListener("mousedown", handler);
//     return () => document.removeEventListener("mousedown", handler);
//   }, [onClose, anchorRef]);

//   const vitals = patient?.vitals_json || {};

//   const TABS = [
//     { id:"vitals",   label:"Vitals" },
//     { id:"exam",     label:"Exam"   },
//     { id:"labs",     label:"Labs"   },
//     { id:"imaging",  label:"Imaging"},
//     { id:"ecg",      label:"ECG"    },
//   ];

//   return (
//     <div
//       ref={popupRef}
//       className="apple-popup popup-entering"
//       style={{ top: 58, right: 12, width: 340 }}
//     >
//       {/* Tab bar — Apple segment-control feel */}
//       <div style={{
//         display:"flex", padding:"10px 10px 0",
//         borderBottom: "1px solid var(--bone-5)",
//         gap: 2,
//       }}>
//         {TABS.map(t => (
//           <button
//             key={t.id}
//             onClick={() => setActiveTab(t.id)}
//             style={{
//               flex:1, padding:"7px 4px",
//               border:"none", borderRadius:"8px 8px 0 0",
//                background: activeTab === t.id ? "var(--ground-4)" : "transparent",
//               fontFamily:"var(--mono)", fontSize:9, letterSpacing:"0.08em",
//               textTransform:"uppercase", cursor:"pointer",
//               color: activeTab === t.id ? "var(--text)" : "var(--text3)",
//               fontWeight: activeTab === t.id ? 600 : 400,
//               transition:"all 0.15s",
//               boxShadow: activeTab === t.id ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
//             }}
//           >
//             {t.label}
//           </button>
//         ))}
//       </div>

//       {/* Content */}
//       <div className="popup-scroll" style={{ maxHeight: 500, overflowY:"auto", padding:"14px 14px 16px" }}>

//         {/* ── VITALS ── */}
//         {activeTab === "vitals" && (
//           <div>
//             <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:14 }}>
//               {[
//                 { label:"Heart Rate",  value: vitals.hr    ? `${vitals.hr}`   : "96",   unit:"bpm",  color:"var(--blood)" },
//                 { label:"Blood Press", value: vitals.bp    || "100/70",                  unit:"",     color:"var(--bone-2)" },
//                 { label:"Resp Rate",   value: vitals.rr    ? `${vitals.rr}`   : "22",   unit:"/min", color:"var(--vital)" },
//                 { label:"Temperature", value: vitals.temp  ? `${vitals.temp}` : "37.2", unit:"°C",   color:"var(--amber)" },
//                 { label:"SpO₂",        value: vitals.spo2  ? `${vitals.spo2}` : "97",   unit:"%",    color:"var(--vital)" },
//                 { label:"Weight",      value: vitals.weight? `${vitals.weight}`: "—",   unit:"kg",   color:"var(--text3)" },
//               ].map(v => (
//                 <div key={v.label} style={{
//                   padding:"11px 13px", borderRadius:12,
//                   background: "var(--ground-3)",
//                   border:"1px solid rgba(0,0,0,0.07)",
//                   boxShadow:"0 1px 3px rgba(0,0,0,0.05)",
//                 }}>
//                   <div style={{ fontFamily:"var(--mono)", fontSize:8, color:"var(--text3)", letterSpacing:"0.1em", marginBottom:4 }}>
//                     {v.label.toUpperCase()}
//                   </div>
//                   <div style={{ display:"flex", alignItems:"baseline", gap:3 }}>
//                     <span style={{ fontFamily:"var(--sans)", fontSize:20, fontWeight:600, color:v.color, letterSpacing:"-0.02em", lineHeight:1 }}>
//                       {v.value}
//                     </span>
//                     {v.unit && (
//                       <span style={{ fontFamily:"var(--mono)", fontSize:10, color:"var(--text3)" }}>{v.unit}</span>
//                     )}
//                   </div>
//                 </div>
//               ))}
//             </div>

//             {/* ECG rhythm strip — styled like a real monitor */}
//             <div style={{
//               padding:"12px 14px", borderRadius:12,
//               background: "var(--ground-4)",
//               border: "1px solid var(--bone-5)",
//             }}>
//               <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:8 }}>
//                 <span style={{ fontFamily:"var(--mono)", fontSize:8, color:"var(--text3)", letterSpacing:"0.1em" }}>RHYTHM STRIP</span>
//                 <div style={{ display:"flex", alignItems:"center", gap:4 }}>
//                   <div style={{ width:5, height:5, borderRadius:"50%", background:"var(--vital)", animation:"pulse 2.5s ease-in-out infinite" }}/>
//                   <span style={{ fontFamily:"var(--mono)", fontSize:8, color: "var(--vital)" }}>NORMAL SINUS</span>
//                 </div> 
//               </div>
//               <svg viewBox="0 0 300 48" width="100%" height="36">
//                 <rect width="300" height="48" fill= "rgba(26,122,58,0.04)" rx="6"/>
//                 {[12,24,36].map(y => (
//                   <line key={y} x1="0" y1={y} x2="300" y2={y} stroke= "rgba(26,122,58,0.12)" strokeWidth="0.5"/>
//                 ))}
//                 {[60,120,180,240].map(x => (
//                   <line key={x} x1={x} y1="0" x2={x} y2="48" stroke= "rgba(26,122,58,0.12)" strokeWidth="0.5"/>
//                 ))}
//                 <path
//                   d="M0,24 L22,24 L26,24 L29,8 L32,40 L35,2 L38,46 L41,24 L65,24 L105,24 L109,8 L112,40 L115,2 L118,46 L121,24 L145,24 L185,24 L189,8 L192,40 L195,2 L198,46 L201,24 L225,24 L265,24 L269,8 L272,40 L275,2 L278,46 L281,24 L300,24"
//                   fill="none" stroke= "var(--vital)" strokeWidth="1.4" strokeLinecap="round"
//                   strokeDasharray="600" className="ecg-line"
//                   style={{ filter:  "drop-shadow(0 0 4px var(--vital-glow))" }}
//                 />
//               </svg>
//             </div> 
//           </div>
//         )}

//         {/* ── EXAM ── */}
//         {activeTab === "exam" && (
//           <div>
//             <div style={{ fontFamily:"var(--mono)", fontSize:9, color:"var(--text3)", letterSpacing:"0.1em", marginBottom:12 }}>EXAMINATION FINDINGS</div>
//             {(findings||[]).length === 0 ? (
//               <div style={{ textAlign:"center", padding:"24px 0", fontFamily:"var(--sans)", fontSize:12, color:"var(--text3)", fontStyle:"italic" }}>
//                 Perform examination to record findings
//               </div>
//             ) : (
//               (() => {
//                 const grouped = {};
//                 (findings||[]).forEach(f => {
//                   const k = f.examination_type || "General";
//                   if (!grouped[k]) grouped[k] = [];
//                   grouped[k].push(f);  
//                 });

                


//                 return Object.entries(grouped).map(([type, items]) => (
//                   <div key={type} style={{ marginBottom:14 }}>
//                     <div style={{ fontFamily:"var(--mono)", fontSize:8, color:"var(--text3)", letterSpacing:"0.1em", textTransform:"uppercase", marginBottom:6 }}>
//                       {type.replace(/_/g," ")}
//                     </div>
//                     {items.map(f => (
//                       <div key={f.id} style={{
//                         display:"flex", justifyContent:"space-between", alignItems:"flex-start",
//                         padding:"8px 0", borderBottom:"1px solid rgba(0,0,0,0.05)",
//                       }}>
//                         <div style={{ flex:1 }}>
//                           <div style={{ fontFamily:"var(--sans)", fontSize:12, color:"var(--text)", fontWeight:400 }}>{f.finding_name}</div>
//                           {f.description && <div style={{ fontFamily:"var(--sans)", fontSize:10, color:"var(--text3)", marginTop:2, lineHeight:1.4 }}>{f.description}</div>}
//                         </div>
//                         <span style={{
//                           fontFamily:"var(--mono)", fontSize:9, padding:"2px 8px", borderRadius:6,
//                         background: f.is_positive ? "var(--blood-dim)" : "var(--vital-dim)",
//                            color: f.is_positive ? "var(--blood)" : "var(--vital)",
//                           border: `1px solid ${f.is_positive ? "var(--blood)" : "var(--vital)"} + "30"`,
//                           marginLeft:8, flexShrink:0,
//                         }}>
//                           {f.is_positive ? "+ve" : "−ve"}
//                         </span>
//                       </div>
//                     ))}
//                   </div>
//                 ));
//               })()
//             )}
//           </div>
//         )}

//         {/* ── LABS ── */}
//         {activeTab === "labs" && (
//           <PopupAssetsPanel assets={reportAssets} emptyLabel="No lab reports available" />
//         )}

//         {/* ── IMAGING ── */}
//         {activeTab === "imaging" && (
//           <PopupAssetsPanel assets={radioAssets} emptyLabel="No imaging available" />
//         )}

//         {/* ── ECG ── */}
//         {activeTab === "ecg" && (
//           <PopupAssetsPanel assets={ecgAssets} emptyLabel="No ECG uploaded" />
//         )}
//       </div>
//     </div>
//   );
// }

/* ── Image panel inside the vitals popup ─────────────────────── */
function PopupAssetsPanel({ assets, emptyLabel }) {
  const [modalImg, setModalImg] = useState(null);

  if (!assets?.length) return (
    <div style={{ textAlign:"center", padding:"28px 0" }}>
      <div style={{ fontSize:28, marginBottom:8 }}>🔬</div>
      <div style={{ fontFamily:"var(--sans)", fontSize:12, color:"var(--text3)", fontStyle:"italic" }}>{emptyLabel}</div>
    </div>
  );

  return (
    <div>
      {assets.map(a => {
        const { data } = supabase.storage.from("patient-assets").getPublicUrl(a.storage_path);
        const url = data?.publicUrl;
        return (
          <div key={a.id} style={{ marginBottom:14 }}>
            <div style={{ fontFamily:"var(--mono)", fontSize:9, color:"var(--text3)", marginBottom:6, letterSpacing:"0.06em" }}>
              {a.label.toUpperCase()}
            </div>
            <div style={{ position:"relative" }}>
              <img src={url} alt={a.label}
                style={{ width:"100%", borderRadius:10, maxHeight:200, objectFit:"contain",
                  background:"rgba(0,0,0,0.03)", cursor:"zoom-in",
                  border:"1px solid rgba(0,0,0,0.07)" }}
                onClick={() => setModalImg({ url, title:a.label })}
              />
              <button
                onClick={() => setModalImg({ url, title:a.label })}
                style={{
                  position:"absolute", bottom:8, right:8,
                  padding:"4px 10px", borderRadius:8,
                  background: "rgba(13,12,11,0.85)", color:"#fff",
                  border:"none", fontFamily:"var(--mono)", fontSize:9,
                  cursor:"pointer", backdropFilter:"blur(4px)",
                }}
              >
                🔍 Zoom
              </button>
            </div>
            {a.metadata?.findings && (
              <div style={{
                marginTop:6, padding:"8px 10px", borderRadius:8,
                background:"rgba(0,0,0,0.025)",
                fontFamily:"var(--sans)", fontSize:11, color:"var(--text2)", lineHeight:1.6,
              }}>
                {a.metadata.findings}
              </div>
            )}
          </div>
        );
      })}
      {/* Reuse the existing ImageZoomModal from App.jsx */}
      {modalImg && (
        <ImageZoomModal src={modalImg.url} title={modalImg.title} onClose={() => setModalImg(null)}/>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   4.  CHAT BUBBLE (new, matches the popup aesthetic)
══════════════════════════════════════════════════════════════════ */
function SimChatBubble({ msg, patient }) {
  const isPatient = msg.role === "assistant";
  const isSystem  = msg.role === "system";
 
  if (isSystem) return (
    <div style={{
      margin: "6px 0", padding: "8px 14px", borderRadius: 10,
      background: "rgba(204,34,0,0.08)", border: "1px solid rgba(204,34,0,0.2)",
      fontFamily: "var(--mono)", fontSize: 11, color: "var(--blood)", textAlign: "center",
    }}>
      {msg.content}
    </div>
  );
 
  return (
    <div style={{
      display: "flex",
      justifyContent: isPatient ? "flex-start" : "flex-end",
      marginBottom: 12, gap: 8, alignItems: "flex-end",
    }}
    className="fade-in"
    >
      {isPatient && (
        <div style={{
          width: 26, height: 26, borderRadius: "50%",
          background: "var(--ground-3)", border: "1px solid var(--bone-5)",
          flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center",
          fontFamily: "var(--sans)", fontSize: 10, fontWeight: 600, color: "var(--bone-2)",
        }}>
          {patient?.name?.[0] || "P"}
        </div>
      )}
      <div className={isPatient ? "sim-bubble-patient" : "sim-bubble-student"}>
        {isPatient && (
          <div style={{
            fontFamily: "var(--mono)", fontSize: 9,
            color: "var(--bone-3)", marginBottom: 4, letterSpacing: "0.08em",
          }}>
            {patient?.name}
          </div>
        )}
        <div style={{
          fontFamily: isPatient ? "var(--serif)" : "var(--sans)",
          fontStyle:  isPatient ? "italic" : "normal",
          fontSize: 13.5, lineHeight: 1.72,
          /* ✅ FIX Step 10: bone text on dark patient bubble, ground text on bone student bubble */
          color: isPatient ? "var(--bone)" : "var(--ground)",
        }}>
          {msg.content}
        </div>
      </div>
    </div>
  );
}

function SimTypingBubble({ patient }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 8, marginBottom: 12 }}>
      <div style={{
        width: 26, height: 26, borderRadius: "50%",
        background: "var(--ground-3)", border: "1px solid var(--bone-5)",
        flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: "var(--sans)", fontSize: 10, fontWeight: 600, color: "var(--bone-2)",
      }}>
        {patient?.name?.[0] || "P"}
      </div>
      <div className="sim-bubble-patient" style={{ padding: "12px 16px" }}>
        <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
          {[0, 1, 2].map(i => (
            <div key={i} style={{
              width: 5, height: 5, borderRadius: "50%", background: "var(--blood)",
            }} className={`typing-dot-${i + 1}`}/>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   5.  SIMULATION VIEW   
══════════════════════════════════════════════════════════════════ */
/* ══════════════════════════════════════════════════════════════════
   SimulationView — DROP-IN REPLACEMENT
   Fix: missing comma after boxShadow value in chat popup div (line ~5671)
══════════════════════════════════════════════════════════════════ */

function SimulationView({ user, patient, onExit, onDebrief }) {
  const [messages, setMessages]               = useState([]);
  const [input, setInput]                     = useState("");
  const [loading, setLoading]                 = useState(false);
  const [stage, setStage]                     = useState("chief_complaint");
  const [h2tNotes, setH2tNotes] = useState([]);

  const [showStageDropdown, setShowStageDropdown] = useState(false);
  const [showVitalsPopup,   setShowVitalsPopup]   = useState(false);

  const [assets,   setAssets]   = useState([]);
  const [findings, setFindings] = useState([]);
  const [session,  setSession]  = useState(null);
  const [diagnosisInput, setDiagnosisInput] = useState("");
  const [showDxModal,    setShowDxModal]    = useState(false);
  const [showCaseStudy,  setShowCaseStudy]  = useState(false);
  const chatEnd        = useRef(null);
  const stageDropRef   = useRef(null);
  const vitalsDropRef  = useRef(null);

  const stageIdx    = FLOW_STAGES.findIndex(s => s.id === stage);
  const isExamStage = EXAM_STAGES.has(stage);

  useEffect(() => {
    initSession();
    loadAssets();
    loadFindings();
    setMessages([{ role: "assistant", content: patient.chief_complaint, ts: Date.now() }]);
  }, []);

  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const initSession = async () => {
    const { data } = await supabase.from("simulation_sessions").insert({
      user_id: user.id, patient_id: patient.id, specialty: patient.specialty,
      difficulty: patient.difficulty, status: "active", current_stage: "chief_complaint",
      started_at: new Date().toISOString(),
    }).select().single();
    if (data) setSession(data);
  };

  const loadAssets   = async () => {
    const { data } = await supabase.from("patient_assets").select("*").eq("patient_id", patient.id).order("sort_order");
    setAssets(data || []);
  };

  const loadFindings = async () => {
    const { data } = await supabase.from("patient_findings").select("*").eq("patient_id", patient.id).order("sort_order");
    setFindings(data || []);
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg = { role: "user", content: input.trim(), ts: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput(""); setLoading(true);
    try {
      const history = messages.map(m => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content }));
      const reply   = await callModel(
        MODELS.PATIENT_ROLEPLAY,
        buildPatientSystemPrompt(patient, findings),
        [...history, { role: "user", content: userMsg.content }],
        400
      );
      setMessages(prev => [...prev, { role: "assistant", content: reply, ts: Date.now() }]);
      autoAdvanceStage(userMsg.content);
      if (session) {
        const t = messages.length + 1;
        await supabase.from("conversation_turns").insert([
          { session_id: session.id, role: "user",      content: userMsg.content, turn_number: t,   input_type: "question"         },
          { session_id: session.id, role: "assistant", content: reply,           turn_number: t + 1, input_type: "patient_response" },
        ]);
      }
    } catch (err) {
      setMessages(prev => [...prev, { role: "system", content: `⚠ ${err.message}`, ts: Date.now() }]);
    } finally { setLoading(false); }
  };

 const autoAdvanceStage = (text) => {
  const l = text.toLowerCase();
  if (l.includes("pallor") || l.includes("icterus") || l.includes("general exam")) setStage("general_examination");
  else if (l.includes("head") && l.includes("toe")) setStage("head_to_toe");
  else if (l.includes("invest") || l.includes("blood test") || l.includes("usg") || l.includes("x-ray")) setStage("investigations");
  else if (l.includes("diagnos")) setStage("provisional_diagnosis");
};

const submitDiagnosis = async () => {
  if (!diagnosisInput.trim()) return;
  if (session) {
    await supabase.from("simulation_sessions").update({
      student_diagnosis: diagnosisInput, status: "completed",
      completed_at: new Date().toISOString(),
      student_notes: h2tNotes,                              // NEW
    }).eq("id", session.id);
  }
  onDebrief({ session, patient, studentDiagnosis: diagnosisInput, notes: h2tNotes });   // NEW notes


  const toggleStageDropdown = () => {
    setShowVitalsPopup(false);
    setShowStageDropdown(v => !v);
  };

  const toggleVitalsPopup = () => {
    setShowStageDropdown(false);
    setShowVitalsPopup(v => !v);
  };

  const vitals = patient.vitals_json || {};

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", overflow: "hidden", position: "relative" }}>

      {/* ═══ DOCTOR-POV BACKGROUND ══════════════════════════════ */}
      <div className="sim-bg">
        <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.25, pointerEvents: "none" }}>
          <filter id="grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="4" stitchTiles="stitch"/>
            <feColorMatrix type="saturate" values="0"/>
          </filter>
          <rect width="100%" height="100%" filter="url(#grain)" opacity="0.18"/>
        </svg>
        <div className="sim-desk"/>
        <div style={{
          position: "absolute", top: -120, left: -80,
          width: 500, height: 500, borderRadius: "50%",
          background: "radial-gradient(circle, rgba(255,248,220,0.35) 0%, transparent 65%)",
          pointerEvents: "none",
        }}/>
      </div>

      {/* ═══ PATIENT FIGURE ══════════════════════════════════════ */}
      <div style={{
        position: "absolute",
        bottom: 90,
        left: "50%", transform: "translateX(-50%)",
        zIndex: 2,
        display: "flex", flexDirection: "column", alignItems: "center",
        pointerEvents: "none",
        userSelect: "none",
      }}>
        {patient.patient_image_url ? (
          <img
            src={patient.patient_image_url}
            alt={patient.name}
            style={{
              height: 320,
              objectFit: "contain",
              objectPosition: "top",
              filter: "drop-shadow(0 12px 32px rgba(0,0,0,0.22))",
            }}
          />
        ) : (
          <svg width="180" height="300" viewBox="0 0 180 300"
            style={{ filter: "drop-shadow(0 8px 24px rgba(0,0,0,0.18))" }}>
            <path d="M55 100 Q45 110 40 150 L36 260 Q90 270 144 260 L140 150 Q135 110 125 100 Z"
              fill="#d4c4a8" stroke="rgba(0,0,0,0.08)" strokeWidth="1"/>
            <path d="M70 100 Q90 115 110 100 L100 80 Q90 90 80 80 Z"
              fill="#c9b898" stroke="rgba(0,0,0,0.08)" strokeWidth="0.8"/>
            <rect x="78" y="60" width="24" height="44" rx="10"
              fill="#c8a882" stroke="rgba(0,0,0,0.07)" strokeWidth="1"/>
            <ellipse cx="90" cy="44" rx="34" ry="40"
              fill="#c8a882" stroke="rgba(0,0,0,0.07)" strokeWidth="1"/>
            <path d="M56 36 Q58 8 90 6 Q122 8 124 36 Q118 14 90 12 Q62 14 56 36Z"
              fill="#3d2b1f" opacity="0.75"/>
            <ellipse cx="78" cy="40" rx="5" ry="4" fill="white" opacity="0.9"/>
            <ellipse cx="102" cy="40" rx="5" ry="4" fill="white" opacity="0.9"/>
            <circle cx="79" cy="40.5" r="2.5" fill="#1a0f05"/>
            <circle cx="103" cy="40.5" r="2.5" fill="#1a0f05"/>
            <ellipse cx="78" cy="40" rx="5" ry="4" fill="rgba(245,200,50,0.22)" opacity="0.8"/>
            <ellipse cx="102" cy="40" rx="5" ry="4" fill="rgba(245,200,50,0.22)" opacity="0.8"/>
            <path d="M87 52 Q90 58 93 52" fill="none" stroke="#a07850" strokeWidth="1.3" strokeLinecap="round"/>
            <path d={loading ? "M80 65 Q90 70 100 65" : "M82 64 Q90 62 98 64"}
              fill="none" stroke="#a07850" strokeWidth="1.4" strokeLinecap="round"/>
            <path d="M42 152 Q24 175 22 210" fill="none" stroke="#c8a882" strokeWidth="22" strokeLinecap="round"/>
            <path d="M138 152 Q156 175 158 210" fill="none" stroke="#c8a882" strokeWidth="22" strokeLinecap="round"/>
            <ellipse cx="22" cy="216" rx="12" ry="14" fill="#c8a882" stroke="rgba(0,0,0,0.06)" strokeWidth="0.8"/>
            <ellipse cx="158" cy="216" rx="12" ry="14" fill="#c8a882" stroke="rgba(0,0,0,0.06)" strokeWidth="0.8"/>
          </svg>
        )}

        <div style={{
          marginTop: 8,
          padding: "4px 14px",
          background: "rgba(13,12,11,0.85)",
          backdropFilter: "blur(12px)",
          border: "1px solid var(--bone-5)",
          borderRadius: 20,
          fontFamily: "var(--mono)", fontSize: 10, color: "var(--text2)",
          boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
          letterSpacing: "0.06em",
          pointerEvents: "none",
        }}>
          {patient.name} · {patient.age}y · {patient.sex}
        </div>
      </div>

      {/* ═══ TOP BAR ═════════════════════════════════════════════ */}
      <header style={{
        position: "relative", zIndex: 20,
        height: 52, padding: "0 14px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        background: "rgba(13,12,11,0.92)",
        backdropFilter: "blur(20px) saturate(1.6)",
        borderBottom: "1px solid var(--bone-5)",
      }}>
        {/* LEFT */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button className="btn btn-sm" onClick={onExit}
            style={{ padding: "5px 12px", borderRadius: 8 }}>
            ← Exit
          </button>

          <button
            ref={stageDropRef}
            onClick={toggleStageDropdown}
            style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "6px 14px", borderRadius: 10,
              border: "1px solid var(--bone-5)",
              background: showStageDropdown ? "rgba(232,226,212,0.08)" : "rgba(13,12,11,0.7)",
              backdropFilter: "blur(12px)",
              cursor: "pointer", transition: "all 0.15s",
              boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
            }}
          >
            <span style={{ fontSize: 14 }}>{FLOW_STAGES.find(s => s.id === stage)?.icon}</span>
            <span style={{ fontFamily: "var(--sans)", fontSize: 12, fontWeight: 500, color: "var(--bone)" }}>
              {FLOW_STAGES.find(s => s.id === stage)?.label}
            </span>
            <div style={{ display: "flex", gap: 2, marginLeft: 4 }}>
              {FLOW_STAGES.map((_, i) => (
                <div key={i} style={{
                  width: 4, height: 4, borderRadius: "50%",
                  background: i < stageIdx ? "var(--vital)" : i === stageIdx ? "var(--blood)" : "var(--bone-5)",
                  transition: "background 0.3s",
                }}/>
              ))}
            </div>
            <svg width="10" height="6" viewBox="0 0 10 6" fill="none"
              style={{ opacity: 0.4, marginLeft: 2, transition: "transform 0.2s", transform: showStageDropdown ? "rotate(180deg)" : "none" }}>
              <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>

        {/* CENTER */}
        <Logo size="sm"/>

        {/* RIGHT */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            {[
              { label: "HR",   value: vitals.hr   ? `${vitals.hr}`    : "96",  color: "var(--blood)",  unit: "bpm" },
              { label: "BP",   value: vitals.bp   || "100/70",                  color: "var(--bone-2)", unit: ""    },
              { label: "SpO₂", value: vitals.spo2 ? `${vitals.spo2}%` : "97%", color: "var(--vital)",  unit: ""    },
            ].map(v => (
              <div key={v.label} style={{
                display: "flex", alignItems: "baseline", gap: 3,
                padding: "5px 10px", borderRadius: 8,
                background: "rgba(13,12,11,0.7)",
                border: "1px solid var(--bone-5)",
                backdropFilter: "blur(8px)",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}>
                <span style={{ fontFamily: "var(--mono)", fontSize: 8, color: "var(--text3)", letterSpacing: "0.06em" }}>{v.label}</span>
                <span style={{ fontFamily: "var(--sans)", fontSize: 12, fontWeight: 600, color: v.color, letterSpacing: "-0.01em" }}>{v.value}</span>
                {v.unit && <span style={{ fontFamily: "var(--mono)", fontSize: 8, color: "var(--text3)" }}>{v.unit}</span>}
              </div>
            ))}
          </div>

          <button
            ref={vitalsDropRef}
            onClick={toggleVitalsPopup}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "6px 14px", borderRadius: 10,
              border: "1px solid var(--bone-5)",
              background: showVitalsPopup ? "rgba(204,34,0,0.08)" : "rgba(13,12,11,0.7)",
              backdropFilter: "blur(12px)",
              cursor: "pointer", transition: "all 0.15s",
              boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
            }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <rect x="1" y="7" width="2" height="6" rx="1" fill={showVitalsPopup ? "var(--blood)" : "rgba(0,0,0,0.35)"}/>
              <rect x="4.5" y="4" width="2" height="9" rx="1" fill={showVitalsPopup ? "var(--blood)" : "rgba(0,0,0,0.35)"}/>
              <rect x="8" y="1" width="2" height="12" rx="1" fill={showVitalsPopup ? "var(--blood)" : "rgba(0,0,0,0.35)"}/>
              <rect x="11.5" y="5" width="2" height="8" rx="1" fill={showVitalsPopup ? "var(--blood)" : "rgba(0,0,0,0.35)"}/>
            </svg>
            <span style={{ fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.08em", color: showVitalsPopup ? "var(--blood)" : "var(--bone-2)" }}>
              VITALS
            </span>
            <svg width="10" height="6" viewBox="0 0 10 6" fill="none"
              style={{ opacity: 0.4, transition: "transform 0.2s", transform: showVitalsPopup ? "rotate(180deg)" : "none" }}>
              <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>

          <button className="btn btn-sm" onClick={() => setShowDxModal(true)}
            style={{ borderColor: "var(--vital)", color: "var(--vital)", background: "var(--vital-dim)" }}>
            Submit Dx
          </button>
        </div>
      </header>

      {/* ═══ STAGE DROPDOWN ══════════════════════════════════════ */}
      {showStageDropdown && (
        <StageDropdown
          stage={stage}
          stageIdx={stageIdx}
          onSelectStage={s => setStage(s)}
          onClose={() => setShowStageDropdown(false)}
          anchorRef={stageDropRef}
        />
      )}

      {/* ═══ VITALS POPUP ════════════════════════════════════════ */}
      {showVitalsPopup && (
        <VitalsPopup
          patient={patient}
          findings={findings}
          assets={assets}
          onClose={() => setShowVitalsPopup(false)}
          anchorRef={vitalsDropRef}
        />
      )}

      {/* ═══ MAIN CONTENT ════════════════════════════════════════ */}
      <div style={{ position: "relative", zIndex: 10, flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>

        {/* ── EXAM STAGES — full-width frosted panel ── */}
        {isExamStage ? (
          <div style={{
            position: "absolute", inset: "12px 12px 0 12px",
            background: "rgba(13,12,11,0.94)",
            backdropFilter: "blur(28px) saturate(1.4)",
            border: "1px solid var(--bone-5)",
            borderRadius: "16px 16px 0 0",
            boxShadow: "0 -4px 32px rgba(0,0,0,0.8)",
            overflow: "hidden", display: "flex", flexDirection: "column",
          }}>
            <div style={{ height: 5, display: "flex", justifyContent: "center", alignItems: "center", flexShrink: 0 }}>
              <div style={{ width: 36, height: 3, borderRadius: 2, background: "var(--bone-4)", marginTop: 3 }}/>
            </div>
            <div className="exam-scroll" style={{ flex: 1, overflowY: "auto" }}>
              {stage === "general_examination"  && <GeneralPhysicalExamPanel patient={patient} findings={findings} assets={assets}/>}
              {stage === "head_to_toe" && <HeadToToePanel assets={assets} notes={h2tNotes} setNotes={setH2tNotes}/>}

              {stage === "systemic_examination" && <SystemicExamPanel findings={findings} assets={assets} patient={patient}/>}
              {stage === "investigations"       && <InvestigationsPanel assets={assets}/>}
              {["provisional_diagnosis", "differential", "final_diagnosis"].includes(stage) && (
                <DiagnosisPanel stage={stage} onSubmit={() => setShowDxModal(true)} diagnosisInput={diagnosisInput} setDiagnosisInput={setDiagnosisInput}/>
              )}
            </div>
          </div>

        ) : (
          /* ── CHAT STAGES — floating conversation window ── */
          <>
            <div style={{
              position: "absolute",
              top: 16, left: "50%", transform: "translateX(-50%)",
              width: "min(660px, calc(100vw - 32px))",
              maxHeight: "calc(100vh - 180px)",
              background: "rgba(13,12,11,0.92)",
              backdropFilter: "blur(40px) saturate(1.8)",
              border: "1px solid var(--bone-5)",
              borderRadius: 20,
              /* ✅ FIX: comma was missing between boxShadow and display */
              boxShadow: "0 8px 48px rgba(0,0,0,0.9), 0 2px 8px rgba(0,0,0,1)",
              display: "flex", flexDirection: "column",
              overflow: "hidden",
              zIndex: 5,
            }}>
              {/* Popup titlebar */}
              <div style={{
                padding: "12px 16px 10px",
                display: "flex", alignItems: "center", gap: 10,
                borderBottom: "1px solid var(--bone-5)",
                flexShrink: 0,
              }}>
                <div style={{ display: "flex", gap: 5 }}>
                  {["#ff5f57", "#ffbd2e", "#28c840"].map(c => (
                    <div key={c} style={{ width: 11, height: 11, borderRadius: "50%", background: c, border: `1px solid ${c}cc` }}/>
                  ))}
                </div>
                <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <div style={{
                    display: "flex", alignItems: "center", gap: 6,
                    padding: "4px 12px", borderRadius: 8,
                    background: "rgba(232,226,212,0.04)",
                    fontFamily: "var(--sans)", fontSize: 11, color: "var(--text3)",
                  }}>
                    <div style={{
                      width: 5, height: 5, borderRadius: "50%",
                      background: loading ? "var(--amber)" : "var(--vital)",
                      animation: loading ? "pulse 1.5s ease-in-out infinite" : "none",
                    }}/>
                    <span style={{ fontFamily: "var(--mono)", fontSize: 9, letterSpacing: "0.06em" }}>
                      {patient.name?.toUpperCase()} · {FLOW_STAGES.find(s => s.id === stage)?.label.toUpperCase()}
                    </span>
                  </div>
                </div>
                <div style={{ width: 60 }}/>
              </div>

              {/* Messages */}
              <div style={{ flex: 1, overflowY: "auto", padding: "16px 18px 8px" }} className="popup-scroll">
                {messages.map((m, i) => <SimChatBubble key={i} msg={m} patient={patient}/>)}
                {loading && <SimTypingBubble patient={patient}/>}
                <div ref={chatEnd}/>
              </div>

              {/* Input bar */}
              <div style={{
                padding: "10px 14px 14px",
                display: "flex", gap: 8, alignItems: "flex-end",
                flexShrink: 0,
                borderTop: "1px solid rgba(0,0,0,0.06)",
              }}>
                <div style={{
                  flex: 1, display: "flex", alignItems: "flex-end",
                  background: "rgba(24,22,18,0.95)",
                  border: "1px solid var(--bone-5)",
                  borderRadius: 22, padding: "2px 4px 2px 14px",
                  boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
                }}>
                  <textarea
                    placeholder="Ask the patient a question…"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                    rows={1}
                    style={{
                      flex: 1, border: "none", background: "transparent", outline: "none",
                      fontFamily: "var(--sans)", fontSize: 13, color: "var(--text)",
                      lineHeight: 1.5, resize: "none", padding: "8px 0",
                      maxHeight: 100, overflowY: "auto",
                    }}
                  />
                  <button
                    onClick={sendMessage}
                    disabled={loading || !input.trim()}
                    style={{
                      width: 32, height: 32, borderRadius: "50%", flexShrink: 0,
                      background: (loading || !input.trim()) ? "var(--ground-4)" : "var(--blood)",
                      border: "none", cursor: (loading || !input.trim()) ? "not-allowed" : "pointer",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      marginBottom: 2, transition: "all 0.18s",
                    }}
                  >
                    {loading ? (
                      <div style={{ width: 14, height: 14, border: "2px solid rgba(255,255,255,0.4)", borderTopColor: "white", borderRadius: "50%", animation: "spin 0.7s linear infinite" }}/>
                    ) : (
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M7 12V2M3 6L7 2L11 6" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* ═══ DIAGNOSIS MODAL ═════════════════════════════════════ */}
      {showDxModal && (
        <div style={{
          position: "fixed", inset: 0,
          background: "rgba(0,0,0,0.85)",
          backdropFilter: "blur(8px)",
          display: "flex", alignItems: "center", justifyContent: "center",
          zIndex: 100,
        }}>
          <div className="apple-popup popup-entering" style={{ padding: 32, width: 460, maxWidth: "90vw" }}>
            <div style={{ fontFamily: "var(--sans)", fontSize: 20, fontWeight: 600, color: "var(--text)", marginBottom: 6 }}>
              Submit Final Diagnosis
            </div>
            <div style={{ fontFamily: "var(--sans)", fontSize: 12, color: "var(--text3)", marginBottom: 20, lineHeight: 1.7 }}>
              This will end the simulation and begin AI evaluation of your clinical performance.
            </div>
            <textarea className="inp" rows={3} style={{ resize: "none", borderRadius: 10 }}
              placeholder="e.g. Decompensated Chronic Liver Disease secondary to Alcoholic Liver Disease with Portal Hypertension, Ascites, and Early Hepatic Encephalopathy"
              value={diagnosisInput} onChange={e => setDiagnosisInput(e.target.value)}/>
            <div style={{ display: "flex", gap: 8, marginTop: 16, justifyContent: "flex-end" }}>
              <button className="btn" onClick={() => setShowDxModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={submitDiagnosis} disabled={!diagnosisInput.trim()}>
                Submit & Evaluate →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ CASE STUDY ══════════════════════════════════════════ */}
      {showCaseStudy && (
       <CaseStudyWriter patient={patient} evaluation={evaluation} studentDiagnosis={studentDiagnosis} notes={notes} onClose={() => setShowCaseStudy(false)} />
      )}
    </div>
  );
}


function buildPatientSystemPrompt(patient, findings=[]) {
  const fs = findings.length>0 ? `\n\nEXAMINATION FINDINGS:\n${findings.map(f=>`- ${f.finding_name}: ${f.is_positive?"POSITIVE":"NEGATIVE"}${f.description?` — ${f.description}`:""}`).join("\n")}` : "";
  return `You are roleplaying as ${patient.name}...
${fs}

${MEDICAL_CONTEXT.PATIENT_ACCURACY_RULES}

STRICT SCOPE: Your ONLY source of truth is the BACKGROUND and EXAMINATION FINDINGS above. If a detail isn't there, you don't know it — say so plainly rather than guessing or elaborating. Do not narrate. Answer the exact question asked, briefly.`;
}
}



/* ═══════════════════════════════════════════════════════════════════════
   VIEW 1 — AUTH
═══════════════════════════════════════════════════════════════════════ */


/* ═══════════════════════════════════════════════════════════════════════
   VIEW 2 — DASHBOARD
═══════════════════════════════════════════════════════════════════════ */
/**
 * MEDISIM — Dashboard Replacement
 * Drop these components into App.jsx, replacing:
 *   - function PatientCard(...)
 *   - function Dashboard(...)
 *
 * ADD these new components just above Dashboard:
 *   - StatStrip
 *   - PatientSwipeCard
 *   - SwipeDeck
 *
 * No other changes needed.
 */

// ─────────────────────────────────────────────────────────────────────
// EXTRA CSS — append this string inside your existing GlobalStyle <style>
// ─────────────────────────────────────────────────────────────────────
/*
PASTE THIS BLOCK inside the template literal in GlobalStyle(), at the very end:

    /* ── Dashboard swipe deck ─────────────────────────────── */
    



// ─────────────────────────────────────────────────────────────────────
// StatStrip — real data from Supabase
// ─────────────────────────────────────────────────────────────────────
function StatStrip({ userId }) {
  const [stats, setStats] = useState({
    totalCases: 0,
    completed: 0,
    avgScore: null,
    bestGrade: null,
    specialties: 0,
    streak: 0,
  });

  useEffect(() => {
    async function load() {
      // Total active cases
      const { count: caseCount } = await supabase
        .from("patients")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true);

      // Unique specialties
      const { data: specs } = await supabase
        .from("patients")
        .select("specialty")
        .eq("is_active", true);
      const uniqueSpecs = new Set((specs || []).map(p => p.specialty)).size;

      // User evaluations
      let avgScore = null, bestGrade = null, completed = 0;
      if (userId) {
        const { data: evals } = await supabase
          .from("evaluations")
          .select("total_score, grade")
          .eq("user_id", userId);

        if (evals?.length) {
          completed = evals.length;
          const scores = evals.map(e => e.total_score).filter(Boolean);
          avgScore = scores.length
            ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
            : null;
          // Best grade: A > B > C > D > F
          const gradeOrder = ["A", "B", "C", "D", "F"];
          const grades = evals.map(e => e.grade).filter(Boolean);
          bestGrade = grades.length
            ? grades.sort((a, b) => gradeOrder.indexOf(a) - gradeOrder.indexOf(b))[0]
            : null;
        }
      }

      setStats({
        totalCases: caseCount || 0,
        completed,
        avgScore,
        bestGrade,
        specialties: uniqueSpecs,
      });
    }
    load();
  }, [userId]);

  const gradeColor = { A: "#22c55e", B: "#84cc16", C: "#f59e0b", D: "#f97316", F: "#ef4444" };

  const cells = [
    {
      icon: "",
      iconBg: "var(--ground-4)",
      val: stats.totalCases,
      valColor: "var(--bone)",
      label: "Active Cases",
      sub: "ready to practice",
    },
    {
      icon: "",
      iconBg: "var(--ground-4)",
      val: stats.specialties,
      valColor: "var(--vital)",
      label: "Specialties",
      sub: "across medicine",
    },
    {
      icon: "",
      iconBg: "var(--ground-4)",
      val: stats.completed,
      valColor: "var(--bone-2)",
      label: "Cases Done",
      sub: userId ? "by you" : "sign in to track",
    },
    {
      icon: stats.bestGrade ? "🏅" : "📊",
      iconBg: "var(--ground-4)",
      val: stats.avgScore !== null ? `${stats.avgScore}%` : stats.bestGrade || "—",
      valColor: stats.bestGrade ? (gradeColor[stats.bestGrade] || "var(--bone-2)") : "var(--bone-2)",
      label: stats.avgScore !== null ? "Avg Score" : "Best Grade",
      sub: stats.bestGrade ? `best: ${stats.bestGrade}` : "complete a case",
    },
  ];

  return (
    <div className="stat-strip">
      {cells.map((c, i) => (
        <div key={i} className="stat-cell">
          <div className="stat-icon" style={{ background: c.iconBg }}>
            {c.icon}
          </div>
          <div className="stat-val" style={{ color: c.valColor }}>
            {c.val}
          </div>
          <div className="stat-lbl">{c.label}</div>
          <div className="stat-sub">{c.sub}</div>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────
// PatientSwipeCard — single polaroid card (non-interactive, used in stack)
// ─────────────────────────────────────────────────────────────────────
function PatientSwipeCard({
  patient,
  style,
  dragX,
  dragY,
  isDragging,
  onPointerDown,
  isTop,
}) {
  const diffColor = {
      easy:     { bg: "var(--vital-dim)",  color: "var(--vital)", text: "Easy"     },
      moderate: { bg: "var(--amber-dim)",  color: "var(--amber)", text: "Moderate" },
      hard:     { bg: "var(--blood-dim)",  color: "var(--blood)", text: "Hard"     },
  };
  const dc = diffColor[patient.difficulty] || { bg: "#f1f5f9", color: "#475569", text: patient.difficulty };
  const vitals = patient.vitals_json || {};

  // swipe hint opacity
  const hintYes = isTop && dragX > 30 ? Math.min((dragX - 30) / 80, 1) : 0;
  const hintNo  = isTop && dragX < -30 ? Math.min((-dragX - 30) / 80, 1) : 0;

  const vitalsList = [
    { val: vitals.hr    ? `${vitals.hr}`   : "—",      lbl: "BPM"  },
    { val: vitals.bp    || "—",                          lbl: "BP"   },
    { val: vitals.spo2  ? `${vitals.spo2}%`: "—",       lbl: "SpO₂" },
    { val: vitals.temp  ? `${vitals.temp}°` : "—",      lbl: "Temp" },
  ];

  return (
    <div
      className="polaroid-card"
      style={style}
      onPointerDown={isTop ? onPointerDown : undefined}
    >
      {/* Photo */}
      <div className="polaroid-photo">
        {patient.patient_image_url ? (
          <img src={patient.patient_image_url} alt={patient.name} />
        ) : (
          // Placeholder gradient with initials
          <div style={{
            width: "100%", height: "100%",
            background: "linear-gradient(160deg, var(--ground-3) 0%, var(--ground-4) 50%, var(--ground-2) 100%)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <div style={{
              width: 80, height: 80, borderRadius: "50%",
              background: "rgba(232,226,212,0.08)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "var(--sans)", fontSize: 32, fontWeight: 700,
              color: "var(--bone-2)",
            }}>
              {patient.name?.[0] || "P"}
            </div>
          </div>
        )}

        {/* Difficulty ribbon — TOP of photo */}
        <div
          className="difficulty-ribbon"
          style={{ background: dc.bg, color: dc.color }}
        >
          {dc.text}
        </div>

        {/* Specialty tag — bottom right of photo */}
        <div style={{
          position: "absolute", bottom: 12, right: 12,
          padding: "4px 10px", borderRadius: 20,
          background: "rgba(13,12,11,0.75)",
          backdropFilter: "blur(8px)",
          fontFamily: "var(--mono)", fontSize: 9,
          color: "var(--bone-2)", letterSpacing: "0.06em",
          border: "1px solid var(--bone-5)",
          boxShadow: "0 1px 4px rgba(0,0,0,0.1)",
        }}>
          {patient.specialty?.replace(/_/g, " ")}
        </div>

        {/* Swipe hints */}
        <div className="swipe-hint-yes" style={{ opacity: hintYes }}>OPEN</div>
        <div className="swipe-hint-no"  style={{ opacity: hintNo }}>SKIP</div>
      </div>

      {/* Polaroid info strip */}
      <div className="polaroid-info">
        <div className="polaroid-name">{patient.name}</div>
        <div className="polaroid-meta">
          {patient.age}y · {patient.sex} · {patient.occupation || "—"}
          <span style={{ marginLeft: 8, color: "#bfdbfe" }}>|</span>
          <span style={{ marginLeft: 8, color: "#94a3b8" }}>{patient.case_code}</span>
        </div>
        <div className="polaroid-complaint">
          "{patient.chief_complaint}"
        </div>
        <div className="polaroid-vitals">
          {vitalsList.map(v => (
            <div key={v.lbl} className="vital-pill">
              <span className="vital-pill-val">{v.val}</span>
              <span className="vital-pill-lbl">{v.lbl}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────
// SwipeDeck — manages the card stack + drag logic
// ─────────────────────────────────────────────────────────────────────
function SwipeDeck({ patients, onOpen }) {
  const [idx, setIdx]       = useState(0);   // index of top card
  const [dragX, setDragX]   = useState(0);
  const [dragY, setDragY]   = useState(0);
  const [dragging, setDragging] = useState(false);
  const [flyDir, setFlyDir] = useState(null); // "left" | "right" | null
  const startPos = useRef({ x: 0, y: 0 });

  const total = patients.length;

  const advance = () => {
    setIdx(i => (i + 1) % total);
    setDragX(0); setDragY(0); setFlyDir(null);
  };

  const flyOut = (dir) => {
    setFlyDir(dir);
    setTimeout(advance, 320);
  };

  // Pointer drag
  const handlePointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    startPos.current = { x: e.clientX - dragX, y: e.clientY - dragY };
    setDragging(true);
  };
  const handlePointerMove = (e) => {
    if (!dragging) return;
    setDragX(e.clientX - startPos.current.x);
    setDragY(e.clientY - startPos.current.y);
  };
const handlePointerUp = useCallback((e) => {
  setDragging(false);
  if (dragX > 90) {
    const patientToOpen = patients[idx];   // capture NOW
    setFlyDir("right");
    setTimeout(() => {
      onOpen(patientToOpen);
      advance();
    }, 200);
  } else if (dragX < -90) {
    flyOut("left");
  } else {
    setDragX(0);
    setDragY(0);
  }
}, [dragX, idx, patients, flyOut, advance, onOpen]);

  // Button handlers
  const btnSkip = () => flyOut("left");
const btnOpen = () => {
  if (!total) return;
  const patientToOpen = patients[idx];   // capture NOW
  setFlyDir("right");
  setTimeout(() => {
    onOpen(patientToOpen);
    advance();
  }, 200);
};
  const btnInfo = () => onOpen(patients[idx]);

  if (total === 0) return (
    <div className="deck-empty">
      <div style={{ fontSize: 48 }}>🏥</div>
      <div style={{ fontFamily: "var(--sans)", fontSize: 16, fontWeight: 600, color: "#1e40af" }}>
        No cases available
      </div>
      <div style={{ fontFamily: "var(--mono)", fontSize: 10, color: "#94a3b8" }}>
        Add patients via admin panel
      </div>
    </div>
  );

  return (
    <div>
      {/* Counter */}
      <div style={{
        textAlign: "center", marginBottom: 12,
        fontFamily: "var(--mono)", fontSize: 10,
        color: "var(--bone-3)" , letterSpacing: "0.12em",
      }}>
        {idx + 1} / {total} CASES
      </div>

      {/* Card stack */}
      <div
        className="swipe-deck-wrap"
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => { if (dragging) { setDragging(false); setDragX(0); setDragY(0); }}}
      >
        {/* Render up to 3 cards (stack effect) */}
        {[2, 1, 0].map(offset => {
          const cardIdx = (idx + offset) % total;
          const isTop   = offset === 0;

          // Stack offset for cards behind
          const stackY    = offset * -8;
          const stackScale= 1 - offset * 0.045;

          // Top card: apply drag transform
          let transform, transition, opacity;
          if (isTop) {
            const rotate = dragX * 0.04;
            if (flyDir === "right") {
              transform = `translate(120vw, ${dragY}px) rotate(${rotate + 20}deg)`;
              transition = "transform 0.32s cubic-bezier(.22,.68,0,1.1)";
              opacity = 1;
            } else if (flyDir === "left") {
              transform = `translate(-120vw, ${dragY}px) rotate(${rotate - 20}deg)`;
              transition = "transform 0.32s cubic-bezier(.22,.68,0,1.1)";
              opacity = 1;
            } else {
              transform = dragging
                ? `translate(${dragX}px, ${dragY * 0.3}px) rotate(${rotate}deg)`
                : `translate(0,0) rotate(0deg)`;
              transition = dragging ? "none" : "transform 0.35s cubic-bezier(.22,.68,0,1.15)";
              opacity = 1;
            }
          } else {
            transform = `translateY(${stackY}px) scale(${stackScale})`;
            transition = "transform 0.35s ease";
            opacity = 1 - offset * 0.15;
          }

          return (
            <PatientSwipeCard
              key={`${cardIdx}-${offset}`}
              patient={patients[cardIdx]}
              isTop={isTop}
              dragX={isTop ? dragX : 0}
              dragY={isTop ? dragY : 0}
              isDragging={isTop && dragging}
              onPointerDown={handlePointerDown}
              style={{ transform, transition, opacity, zIndex: 10 - offset }}
            />
          );
        })}
      </div>

      {/* Action buttons */}
      <div className="swipe-btn-row">
        {/* <button
          className="swipe-btn swipe-btn-skip"
          onClick={btnSkip}
          title="Skip case"
          style={{ border: "2px solid #fecaca" }}
        >
          ✕
        </button> */}
        <button
          className="swipe-btn swipe-btn-info"
          onClick={btnInfo}
          title="Open case"
          style={{ width: 44, height: 44, fontSize: 16, border: "2px solid #bfdbfe" }}
        >
          ℹ
        </button>
        {/* <button
          className="swipe-btn swipe-btn-open"
          onClick={btnOpen}
          title="Start case"
          style={{ border: "2px solid #bbf7d0" }}
        >
          ✓
        </button> */}
      </div>

      {/* Legend */}
      <div style={{
        display: "flex", justifyContent: "center", gap: 24, marginTop: 14,
        fontFamily: "var(--mono)", fontSize: 9, color: "var(--bone-4)", letterSpacing: "0.08em",
      }}>
        <span style={{ color: "var(--blood)" }}>← SKIP</span>
        <span>drag or tap buttons</span>
        <span style={{color: "var(--vital)"}}>OPEN →</span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────
// Dashboard — full replacement
// ─────────────────────────────────────────────────────────────────────


// PatientCard is no longer used — safe to delete it from App.jsx



/* ═══════════════════════════════════════════════════════════════════════
   VIEW 4 — DEBRIEF (with case study prompt)
═══════════════════════════════════════════════════════════════════════ */
function DebriefView({ data, onExit }) {
  const { session, patient, studentDiagnosis, notes } = data;
  const [evaluation, setEvaluation] = useState(null);
  const [loading, setLoading]       = useState(true);
  const [showCaseStudy, setShowCaseStudy] = useState(false);
  const [askCaseStudy,  setAskCaseStudy]  = useState(false);

  useEffect(() => { runEvaluation(); }, []);
 
  const runEvaluation = async () => {
    try {
      const { data: diagData } = await supabase
        .from("patient_diagnosis").select("*")
        .eq("patient_id", patient.id).single();
 
      let conversation = "";
      if (session?.id) {
        const { data: turns } = await supabase
          .from("conversation_turns").select("role,content")
          .eq("session_id", session.id).order("turn_number");
        conversation = (turns || [])
          .map(t => `${t.role === "user" ? "Student" : "Patient"}: ${t.content}`)
          .join("\n");
      }
 
      const correctDx  = diagData?.correct_diagnosis || "Unknown";
      const labRanges  = Object.entries(MEDICAL_CONTEXT.LAB_REFERENCE_RANGES)
        .map(([k, v]) => `${k}: ${v}`).join("; ");
 
      const evalPrompt = `You are a senior clinical educator evaluating a medical student.
PATIENT: ${patient.name}, ${patient.age}y ${patient.sex}
CHIEF COMPLAINT: "${patient.chief_complaint}"
CORRECT DIAGNOSIS: ${correctDx}
ACCEPTABLE DIFFERENTIALS: ${JSON.stringify(diagData?.differential_diagnoses || [])}
STUDENT'S DIAGNOSIS: "${studentDiagnosis}"
TRANSCRIPT: ${conversation.slice(-3000)}
STUDENT'S HEAD-TO-TOE FINDINGS:
${(notes || []).map(n => `[${n.viewLabel}] ${n.text}`).join("\n") || "None recorded"}
LAB RANGES: ${labRanges}
${MEDICAL_CONTEXT.EVALUATION_RULES}
Respond ONLY with valid JSON, no markdown:
{"score":<0-100>,"grade":"<A|B|C|D|F>","correct":<bool>,"diagnosis_feedback":"<2-3 sentences>","history_score":<0-25>,"exam_score":<0-25>,"investigation_score":<0-25>,"diagnosis_score":<0-25>,"strengths":["..."],"missed_clues":["..."],"learning_points":["..."],"management":"<brief>"}`;
 
      const raw    = await callModel(
        MODELS.EVALUATION,
        "Respond ONLY with valid JSON, no markdown.",
        [{ role: "user", content: evalPrompt }],
        1200
      );
      const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());
      setEvaluation({ ...parsed, correct_diagnosis: correctDx });
 
      if (session?.id) {
        await supabase.from("evaluations").upsert({
          session_id: session.id, user_id: session.user_id, patient_id: patient.id,
          specialty: patient.specialty, student_diagnosis: studentDiagnosis,
          actual_diagnosis: correctDx, total_score: parsed.score, grade: parsed.grade,
          evaluation_json: parsed,
        });
      }
    } catch (err) {
      setEvaluation({ score: 0, grade: "F", error: err.message, correct_diagnosis: "Evaluation error" });
    } finally { setLoading(false); }
  };
 
  /* ✅ FIX Step 11b: grade colors use theme vars, not hex */
  const gradeColor = {
    A: "var(--vital)",
    B: "#4ade80",
    C: "var(--amber)",
    D: "var(--blood)",
    F: "var(--blood)",
  };
 
  if (showCaseStudy) {
    return (
      <CaseStudyWriter
        patient={patient} evaluation={evaluation}
        studentDiagnosis={studentDiagnosis}
        onClose={() => setShowCaseStudy(false)}
      />
    );
  }
 
  return (
    <div style={{ minHeight: "100vh", background: "var(--ground)" }}>
      {/* ✅ FIX Step 11a: header background */}
      <header style={{
        position: "sticky", top: 0, zIndex: 40,
        background: "rgba(13,12,11,0.97)",
        backdropFilter: "blur(12px)",
        borderBottom: "1px solid var(--bone-5)",
        padding: "0 24px", height: 52,
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Logo size="sm"/>
          <span style={{
            fontFamily: "var(--mono)", fontSize: 10,
            color: "var(--bone-3)", letterSpacing: "0.1em",
          }}>
            EVALUATION — {patient.name.toUpperCase()}
          </span>
        </div>
        <button className="btn btn-sm" onClick={onExit}>← Dashboard</button>
      </header>
 
      <main style={{ maxWidth: 700, margin: "0 auto", padding: "48px 24px 80px" }}>
        {loading ? (
          <div style={{ textAlign: "center", padding: 80 }}>
            <Spinner size={36}/>
            <div style={{
              fontFamily: "var(--sans)", fontSize: 14,
              color: "var(--bone-3)", marginTop: 16,
            }}>
              Evaluating your clinical performance…
            </div>
          </div>
        ) : evaluation ? (
          <div className="fade-up" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
 
            {/* Grade hero */}
            <div className="card" style={{ padding: 36, textAlign: "center", borderColor: "var(--bone-5)" }}>
              <div style={{
                fontFamily: "var(--condensed)", fontWeight: 900, fontSize: 72,
                color: gradeColor[evaluation.grade] || "var(--vital)",
                lineHeight: 1, marginBottom: 6,
                letterSpacing: "-0.04em",
              }}>
                {evaluation.grade}
              </div>
              <div style={{
                fontFamily: "var(--mono)", fontSize: 28,
                color: "var(--bone)", marginBottom: 16,
              }}>
                {evaluation.score}{" "}
                <span style={{ fontSize: 14, color: "var(--bone-3)" }}>/ 100</span>
              </div>
              <div style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                padding: "7px 18px",
                background: evaluation.correct ? "var(--vital-dim)" : "var(--blood-dim)",
                border: `1px solid ${evaluation.correct ? "var(--vital)" : "var(--blood)"}`,
                borderRadius: 30,
              }}>
                <span>{evaluation.correct ? "✓" : "✗"}</span>
                <span style={{ fontFamily: "var(--sans)", fontSize: 12, color: "var(--bone-2)" }}>
                  {evaluation.correct ? "Correct primary diagnosis" : "Incorrect diagnosis"}
                </span>
              </div>
              <div style={{
                marginTop: 14, fontFamily: "var(--sans)",
                fontSize: 12, color: "var(--bone-3)", lineHeight: 1.8,
              }}>
                Correct:{" "}
                <span style={{ color: "var(--bone)" }}>{evaluation.correct_diagnosis}</span>
                <br/>
                Your answer:{" "}
                <span style={{ color: "var(--bone-2)", fontStyle: "italic" }}>{studentDiagnosis}</span>
              </div>
            </div>
 
            {/* Score breakdown */}
            <div className="card" style={{ padding: 20, borderColor: "var(--bone-5)" }}>
              <div style={{
                fontFamily: "var(--mono)", fontSize: 9,
                color: "var(--bone-3)", letterSpacing: "0.1em", marginBottom: 14,
              }}>
                SCORE BREAKDOWN
              </div>
              {[
                /* ✅ FIX Step 11c: History bar uses bone not accent */
                { label: "History Taking",  score: evaluation.history_score,       max: 25, color: "var(--bone)"   },
                { label: "Examination",     score: evaluation.exam_score,          max: 25, color: "var(--vital)"  },
                { label: "Investigations",  score: evaluation.investigation_score, max: 25, color: "var(--amber)"  },
                { label: "Diagnosis",       score: evaluation.diagnosis_score,     max: 25, color: "var(--blood)"  },
              ].map(({ label, score, max, color }) => {
                const pct = ((score || 0) / max) * 100;
                return (
                  <div key={label} style={{ marginBottom: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                      <span style={{ fontFamily: "var(--sans)", fontSize: 12, color: "var(--bone-2)" }}>
                        {label}
                      </span>
                      <span style={{ fontFamily: "var(--mono)", fontSize: 12, color: "var(--bone)" }}>
                        {score || 0}/{max}
                      </span>
                    </div>
                    {/* ✅ FIX Step 11c: track uses ground-4 not bg3 */}
                    <div style={{ height: 4, background: "var(--ground-4)", borderRadius: 4, overflow: "hidden" }}>
                      <div style={{
                        height: "100%", width: `${pct}%`,
                        background: color, borderRadius: 4,
                        transition: "width 1s ease",
                        boxShadow: `0 0 6px ${color}60`,
                      }}/>
                    </div>
                  </div>
                );
              })}
            </div>
 
            {/* Feedback cards */}
            {[
              { title: "Diagnosis Feedback", content: evaluation.diagnosis_feedback, color: "var(--amber)", icon: "💡" },
              { title: "Management",         content: evaluation.management,         color: "var(--vital)", icon: "💊" },
            ].map(({ title, content, color, icon }) => content && (
              <div key={title} className="card" style={{
                padding: 20, borderLeft: `3px solid ${color}`, borderColor: "var(--bone-5)",
              }}>
                <div style={{
                  fontFamily: "var(--mono)", fontSize: 9, color: "var(--bone-3)",
                  letterSpacing: "0.1em", marginBottom: 10,
                }}>
                  {icon} {title.toUpperCase()}
                </div>
                <div style={{
                  fontFamily: "var(--sans)", fontSize: 13,
                  color: "var(--bone-2)", lineHeight: 1.75,
                }}>
                  {content}
                </div>
              </div>
            ))}
 
            {/* Strengths & missed */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {evaluation.strengths?.length > 0 && (
                <div className="card" style={{ padding: 16, borderColor: "var(--bone-5)" }}>
                  <div style={{
                    fontFamily: "var(--mono)", fontSize: 9, color: "var(--vital)",
                    letterSpacing: "0.1em", marginBottom: 10,
                  }}>
                    ✓ STRENGTHS
                  </div>
                  {evaluation.strengths.map((s, i) => (
                    <div key={i} style={{
                      fontFamily: "var(--sans)", fontSize: 12, color: "var(--bone-2)",
                      marginBottom: 6, paddingLeft: 10,
                      borderLeft: "2px solid var(--vital)",
                    }}>
                      {s}
                    </div>
                  ))}
                </div>
              )}
              {evaluation.missed_clues?.length > 0 && (
                <div className="card" style={{ padding: 16, borderColor: "var(--bone-5)" }}>
                  <div style={{
                    fontFamily: "var(--mono)", fontSize: 9, color: "var(--blood)",
                    letterSpacing: "0.1em", marginBottom: 10,
                  }}>
                    ✗ MISSED CLUES
                  </div>
                  {evaluation.missed_clues.map((s, i) => (
                    <div key={i} style={{
                      fontFamily: "var(--sans)", fontSize: 12, color: "var(--bone-2)",
                      marginBottom: 6, paddingLeft: 10,
                      borderLeft: "2px solid var(--blood)",
                    }}>
                      {s}
                    </div>
                  ))}
                </div>
              )}
            </div>
 
            {/* Learning points */}
            {evaluation.learning_points?.length > 0 && (
              <div className="card" style={{ padding: 20, borderColor: "var(--bone-5)" }}>
                <div style={{
                  fontFamily: "var(--mono)", fontSize: 9, color: "var(--bone-3)",
                  letterSpacing: "0.1em", marginBottom: 14,
                }}>
                  📚 LEARNING POINTS
                </div>
                {evaluation.learning_points.map((s, i) => (
                  <div key={i} style={{ display: "flex", gap: 10, marginBottom: 10 }}>
                    <span style={{
                      fontFamily: "var(--mono)", fontSize: 11,
                      color: "var(--bone)", flexShrink: 0, marginTop: 1,
                    }}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div style={{
                      fontFamily: "var(--sans)", fontSize: 13,
                      color: "var(--bone-2)", lineHeight: 1.7,
                    }}>
                      {s}
                    </div>
                  </div>
                ))}
              </div>
            )}
 
            {/* ✅ FIX Step 11d: case study prompt card border uses blood not accent */}
            {!askCaseStudy ? (
              <div className="card" style={{ padding: 24, borderColor: "var(--blood)", textAlign: "center" }}>
                <div style={{ fontSize: 28, marginBottom: 10 }}>📋</div>
                <div style={{
                  fontFamily: "var(--condensed)", fontWeight: 700, fontSize: 18,
                  color: "var(--bone)", marginBottom: 6,
                  letterSpacing: "-0.02em", textTransform: "uppercase",
                }}>
                  Write the Long Case Sheet?
                </div>
                <div style={{
                  fontFamily: "var(--sans)", fontSize: 12,
                  color: "var(--bone-3)", marginBottom: 20, lineHeight: 1.7,
                }}>
                  AI generates a complete Medicine Long Case sheet with all findings,
                  examination, investigations, and summary — downloadable as PDF.
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
                  <button className="btn btn-primary"
                    onClick={() => { setShowCaseStudy(true); setAskCaseStudy(true); }}>
                    ✍️ Yes, write case sheet
                  </button>
                  <button className="btn" onClick={() => setAskCaseStudy(true)}>Skip</button>
                </div>
              </div>
            ) : null}
 
            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn btn-primary" style={{
                flex: 1, justifyContent: "center", padding: 14,
                borderRadius: 8, fontSize: 14,
              }} onClick={onExit}>
                Return to Dashboard
              </button>
              <button className="btn" style={{ padding: "0 20px", borderRadius: 8 }}
                onClick={() => setShowCaseStudy(true)}>
                📋 Case Sheet
              </button>
            </div>
 
          </div>
        ) : (
          <div style={{ textAlign: "center", color: "var(--bone-3)", padding: 60 }}>
            Evaluation unavailable.
          </div>
        )}
      </main>
    </div>
  );
} 

/* ═══════════════════════════════════════════════════════════════════════
   VIEW 5 — ADD PATIENT
═══════════════════════════════════════════════════════════════════════ */
/* ═══════════════════════════════════════════════════════════════════════
   VIEW 5 — ADD PATIENT  (FULL REWRITE — replace from AddPatientView 
   through DiagnosisEditor; everything else stays identical)
═══════════════════════════════════════════════════════════════════════ */

/* ── Book taxonomy ─────────────────────────────────────────────────── */
// const BOOK_SECTIONS = [
//   {
//     id: "abdomen", label: "Section 1: Abdomen", color: "#3b9eff",
//     cases: [
//       "Chronic liver disease (CLD)",
//       "Acute viral hepatitis",
//       "Liver abscess",
//       "Hepatocellular carcinoma (HCC)",
//       "Primary biliary cirrhosis (PBC)",
//       "Carcinoma of head of the pancreas",
//       "Wilson's disease",
//       "Hereditary hemochromatosis",
//       "Peptic ulcer disease (PUD)",
//       "Inflammatory bowel disease (IBD)",
//       "Abdominal tuberculosis",
//     ],
//   },
//   {
//     id: "respiratory", label: "Section 2: Respiratory", color: "#8b5cf6",
//     cases: [
//       "Asthma",
//       "Chronic obstructive pulmonary disease (COPD)",
//       "Cor pulmonale",
//       "Pneumonia",
//       "Pulmonary tuberculosis",
//       "Bronchiectasis",
//       "Pleural effusion",
//       "Lung carcinoma",
//       "Diffuse parenchymal lung disease (DPLD)",
//     ],
//   },
//   {
//     id: "cardiology", label: "Section 3: Cardiology", color: "#f87171",
//     cases: [
//       "Congestive cardiac failure (CCF)",
//       "Hypertension",
//       "Ischemic heart disease: stable angina",
//       "Acute coronary syndrome",
//       "Mitral stenosis (MS)",
//       "Multiple valvular heart disease",
//       "Eisenmenger's syndrome",
//       "Infective endocarditis",
//     ],
//   },
//   {
//     id: "nephrology", label: "Section 4: Nephrology", color: "#f59e0b",
//     cases: [
//       "Acute glomerulonephritis (AGN)",
//       "Nephrotic syndrome",
//       "Chronic kidney disease (CKD)",
//       "Polycystic kidney disease (PKD)",
//       "Transplanted kidney",
//     ],
//   },
//   {
//     id: "hematology", label: "Section 5: Hematology", color: "#2dd4bf",
//     cases: [
//       "Thalassemia",
//       "Iron deficiency anemia (IDA)",
//       "Aplastic anemia",
//       "Idiopathic thrombocytopenic purpura (ITP)",
//       "Chronic myeloid leukemia (CML)",
//       "Lymphoma",
//       "Multiple myeloma",
//     ],
//   },
//   {
//     id: "endocrine", label: "Section 6: Endocrine", color: "#fb923c",
//     cases: [
//       "Diabetes mellitus",
//       "Hypothyroidism",
//       "Thyrotoxicosis",
//       "Cushing's syndrome",
//       "Addison's disease",
//       "Acromegaly",
//     ],
//   },
//   {
//     id: "rheumatology", label: "Section 7: Rheumatology", color: "#a78bfa",
//     cases: [
//       "Rheumatoid arthritis",
//       "Systemic lupus erythematosus (SLE)",
//       "Dermatomyositis",
//       "Systemic sclerosis",
//       "Ankylosing spondylitis (AS)",
//       "Reactive arthritis",
//     ],
//   },
//   {
//     id: "neuro", label: "Section 8: Nervous System", color: "#34d399",
//     cases: [
//       "Spastic paraparesis — Pott's disease",
//       "Flaccid paraplegia — Guillain-Barré syndrome",
//       "Motor neuron disease",
//       "Multiple sclerosis (MS)",
//       "Cerebrovascular disease (CVD) — hemiplegia",
//       "Subarachnoid hemorrhage (SAH)",
//       "Parkinson's disease",
//       "Peripheral neuropathy",
//     ],
//   },
//   {
//     id: "misc", label: "Section 9: Miscellaneous", color: "#64748b",
//     cases: [
//       "Tubercular lymphadenitis",
//       "Kala azar",
//       "Pyrexia of unknown origin (PUO)",
//     ],
//   },
// ];

/* ── OpenRouter call (reuses same CONFIG/MODELS from App.jsx) ───────── */
// async function callOpenRouter(systemPrompt, userPrompt, maxTokens = 2400) {
//   const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
//     method: "POST",
//     headers: {
//       "Content-Type": "application/json",
//       Authorization: `Bearer ${CONFIG.OPENROUTER_API_KEY}`,
//       "HTTP-Referer": window.location.origin,
//       "X-Title": "MediSim Clinical Platform",
//     },
//     body: JSON.stringify({
//       model: "meta-llama/llama-3.3-70b-instruct",
//       max_tokens: maxTokens,
//       temperature: 0.6,
//       messages: [
//         { role: "system", content: systemPrompt },
//         { role: "user", content: userPrompt },
//       ],
//     }),
//   });
//   if (!res.ok) {
//     const err = await res.json();
//     throw new Error(err?.error?.message || `API error ${res.status}`);
//   }
//   const data = await res.json();
//   return data.choices?.[0]?.message?.content || "";
// }

// /* ── Master AI generation prompt ────────────────────────────────────── */
// async function generatePatientCase(diagnosis, sex, sectionLabel) {
//   const systemPrompt = `You are a senior medical educator creating a realistic, clinically accurate long-case patient for MBBS/MD medical students in India.
// You must follow the EXACT format of a Medicine Long Case Sheet as used in Indian medical colleges.
// All clinical details MUST be 100% medically accurate and internally consistent.
// Respond ONLY with valid JSON — no markdown, no preamble.`;

//   const userPrompt = `Create a complete, realistic long-case patient for the following diagnosis:

// DIAGNOSIS: ${diagnosis}
// SECTION: ${sectionLabel}
// PATIENT SEX: ${sex}

// Generate a JSON object with EXACTLY these keys:

// {
//   "case_code": "short code like MED_CLD_001",
//   "name": "realistic Indian name for ${sex}",
//   "age": <integer, clinically appropriate age for this diagnosis>,
//   "sex": "${sex}",
//   "occupation": "realistic Indian occupation",
//   "chief_complaint": "patient's own words in simple layperson language, 1-2 sentences",
//   "emotional_tone": "one of: cooperative and mildly anxious | cooperative and calm | reluctant and guarded | anxious and talkative | sad and withdrawn",
//   "specialty": "one of: general_medicine | cardiology | pulmonology | neurology | gastroenterology | nephrology | endocrinology | surgery | hematology | rheumatology | endocrinology",
//   "difficulty": "one of: easy | moderate | hard",
//   "vitals": {
//     "hr": <integer bpm>,
//     "bp": "systolic/diastolic mmHg string",
//     "rr": <integer per min>,
//     "temp": <float celsius>,
//     "spo2": <integer percent>,
//     "weight": <float kg>
//   },
//   "case_background": "FULL detailed clinical history in 3rd person for the AI roleplay engine — include: HPI with SOCRATES, onset/duration/progression, all positive symptoms, all negative symptoms (pertinent negatives), past history, drug history, personal history including addictions, family history, socioeconomic history. Minimum 400 words. Medically accurate.",
//   "correct_diagnosis": "complete precise diagnosis with all complications",
//   "differential_diagnoses": ["differential 1", "differential 2", "differential 3", "differential 4"],
//   "key_investigations": ["investigation 1", "investigation 2", "investigation 3"],
//   "management": "standard management 3-4 sentences",
//   "clinical_pearls": ["pearl 1", "pearl 2", "pearl 3"],
//   "findings": [
//     {
//       "finding_name": "name",
//       "examination_type": "one of: general_examination|head_and_neck|cardiovascular|respiratory|abdomen|neurological|musculoskeletal|skin",
//       "is_positive": true or false,
//       "description": "detailed description"
//     }
//   ],
//   "required_images": [
//     {
//       "slot_id": "unique_snake_case_id",
//       "label": "human readable label",
//       "asset_type": "one of: patient_photo|head_to_toe|clinical_photo|ecg|blood_report|lab_report|xray|ct|mri|ultrasound|histopathology|other",
//       "description": "exactly what this image should show — for guidance to the uploader",
//       "is_mandatory": true or false
//     }
//   ]
// }

// REQUIRED IMAGES: Include ALL images that are clinically relevant for ${diagnosis}. For each sign that is visible, include a clinical_photo slot. Always include lab reports and relevant imaging. Minimum 6 image slots, up to 14.
// FINDINGS: Include at minimum 10-15 examination findings across all relevant systems.
// Ensure case_background is detailed enough for an AI to roleplay the patient accurately.`;

//   const raw = await callOpenRouter(systemPrompt, userPrompt, 3000);
//   const clean = raw.replace(/```json|```/g, "").trim();
//   return JSON.parse(clean);
// }
 
async function autoGenerateAndUploadImages(savedPatient, requiredImages, onProgress) {
  const safeName = savedPatient.name.replace(/[^a-zA-Z0-9]/g, "_").toLowerCase();
  const folderName = `${savedPatient.id}_${safeName}`;
  const results = {};

  for (let i = 0; i < requiredImages.length; i++) {
    const slot = requiredImages[i];
    onProgress(i, slot.label);

    // Build a clinically specific prompt per slot
    const prompt = buildGeminiPrompt(savedPatient, slot);

    try {
      const b64 = await generateImageWithGemini(prompt);

      // Convert base64 → Blob
      const byteChars = atob(b64);
      const byteArr = new Uint8Array(byteChars.length);
      for (let j = 0; j < byteChars.length; j++) byteArr[j] = byteChars.charCodeAt(j);
      const blob = new Blob([byteArr], { type: "image/png" });

      // Upload to Supabase public bucket
      const storagePath = `patients/${folderName}/${slot.asset_type}/${slot.slot_id}.png`;
      const { error: sErr } = await supabase.storage
        .from("public")
        .upload(storagePath, blob, { upsert: true, contentType: "image/png" });
      if (sErr) throw sErr;

      const publicPath = `/${storagePath}`;

      // If this is the patient photo, update the patient row
      if (slot.asset_type === "patient_photo") {
        await supabase.from("patients")
          .update({ patient_image_url: publicPath })
          .eq("id", savedPatient.id);
      }

      // Insert into patient_assets
      await supabase.from("patient_assets").insert({
        patient_id: savedPatient.id,
        asset_type: slot.asset_type,
        label: slot.label,
        storage_path: publicPath,
        sort_order: i,
        metadata: { description: slot.description, ai_generated: true },
      });

      results[slot.slot_id] = { success: true, path: publicPath };
    } catch (err) {
      console.warn(`Skipping ${slot.label}:`, err.message);
      results[slot.slot_id] = { success: false, error: err.message };
    }
  }

  return results;
}


function buildGeminiPrompt(patient, slot) {
  const base = `Medical illustration, clinical photography style, clean white background, high detail, realistic.`;
  const patientCtx = `Patient: ${patient.age}-year-old ${patient.sex}, diagnosis: ${patient.case_code}.`;

  const typePrompts = {
    patient_photo:    `${base} ${patientCtx} Full body portrait of a ${patient.age}-year-old ${patient.sex} Indian patient sitting on a hospital chair, wearing a hospital gown, looking at the camera with a tired expression, mild jaundice visible. Plain white background, photorealistic.`,
    clinical_photo:   `${base} ${patientCtx} Close-up clinical photo showing: ${slot.description}. Medical textbook quality.`,
    ecg:              `${base} 12-lead ECG strip on standard ECG paper, clinically accurate findings for: ${slot.description}. Black ink on light yellow grid paper.`,
    blood_report:     `${base} Laboratory blood report document, printed format, showing values for: ${slot.description}. Abnormal values highlighted in red.`,
    lab_report:       `${base} Laboratory report document, printed hospital format, showing results for: ${slot.description}.`,
    xray:             `${base} Chest X-ray radiograph, posteroanterior view, showing: ${slot.description}. Black and white, standard radiological appearance.`,
    ultrasound:       `${base} Abdominal ultrasound image, grayscale, showing: ${slot.description}. Standard sonographic appearance.`,
    ct:               `${base} CT scan image, axial section, showing: ${slot.description}. Standard radiological window.`,
    histopathology:   `${base} Histopathology slide under microscope, H&E stain, showing: ${slot.description}. 400x magnification.`,
  };

  return typePrompts[slot.asset_type] || `${base} ${patientCtx} ${slot.description}`;
}




/* ═══════════════════════════════════════════════════════════════════════
   ADD PATIENT VIEW — Full Rewrite
   
   Architecture:
   ┌─────────────────────────────────────────────────────────────────┐
   │  1. AI Case Generator   → OpenRouter (Llama 3.3 70B)           │
   │  2. ECG Engine          → MIT-BIH PhysioNet public API         │
   │                           + JS McSharry synthesis fallback     │
   │  3. Avatar Engine       → Supabase avatars/ bucket             │
   │                           + Canvas disease overlay             │
   │  4. Clinical Assets     → Supabase patient_assets table        │
   └─────────────────────────────────────────────────────────────────┘

   ── API KEYS / CONFIG REQUIRED ────────────────────────────────────
   Add these to your CONFIG object (top of App.jsx):

   CONFIG = {
     OPENROUTER_API_KEY:    "sk-or-...",          // already present
     ADD_PATIENT_PASSWORD:  "...",                 // already present
     SUPABASE_URL:          "https://xxx.supabase.co",  // already present
     SUPABASE_ANON_KEY:     "eyJ...",              // already present

     // ── NEW: PhysioNet (no key needed — public dataset) ──────────
     PHYSIONET_BASE_URL:    "https://physionet.org/pn-dl/mitdb",
     // MIT-BIH waveforms are fetched via wfdb-reader.js pattern

     // ── NEW: Avatar library config ────────────────────────────────
     // Upload your base avatar PNGs to Supabase bucket named "avatars"
     // Naming convention: {sex}_{age_bucket}_{skin}_{bmi}.png
     //   sex:       male | female
     //   age_bucket: young(18-35) | middle(36-55) | senior(56-80)
     //   skin:      fair | medium | dark
     //   bmi:       lean | normal | overweight | obese
     // Example: male_senior_medium_overweight.png
     // Total combinations = 2×3×3×4 = 72 base images minimum
     // Upload ALL to supabase bucket: "avatars" (public bucket)
     AVATAR_BUCKET: "avatars",
   }

   ── SUPABASE TABLES REQUIRED ──────────────────────────────────────
   patients            (existing)
   patient_findings    (existing)
   patient_diagnosis   (existing)
   patient_assets      (existing)
   patient_ecg         (NEW — see migration below)

   -- NEW TABLE MIGRATION (run in Supabase SQL editor):
   CREATE TABLE patient_ecg (
     id           uuid DEFAULT gen_random_uuid() PRIMARY KEY,
     patient_id   uuid REFERENCES patients(id) ON DELETE CASCADE,
     source       text NOT NULL,  -- 'mitbih' | 'synthetic'
     record_name  text,           -- e.g. '100' for MIT-BIH record 100
     rhythm_type  text,           -- e.g. 'normal_sinus' | 'afib' | etc.
     waveform_i   jsonb,          -- Lead I samples array (float[])
     waveform_ii  jsonb,          -- Lead II samples array
     sample_rate  integer,        -- Hz (360 for MIT-BIH)
     duration_s   float,          -- seconds stored
     metadata     jsonb,
     created_at   timestamptz DEFAULT now()
   );
═══════════════════════════════════════════════════════════════════════ */

/* ── Book taxonomy ─────────────────────────────────────────────────── */
const BOOK_SECTIONS = [
  {
    id: "abdomen", label: "Section 1: Abdomen", color: "#3b9eff",
    cases: [
      "Chronic liver disease (CLD)", "Acute viral hepatitis", "Liver abscess",
      "Hepatocellular carcinoma (HCC)", "Primary biliary cirrhosis (PBC)",
      "Carcinoma of head of the pancreas", "Wilson's disease",
      "Hereditary hemochromatosis", "Peptic ulcer disease (PUD)",
      "Inflammatory bowel disease (IBD)", "Abdominal tuberculosis",
    ],
  },
  {
    id: "respiratory", label: "Section 2: Respiratory", color: "#8b5cf6",
    cases: [
      "Asthma", "Chronic obstructive pulmonary disease (COPD)", "Cor pulmonale",
      "Pneumonia", "Pulmonary tuberculosis", "Bronchiectasis",
      "Pleural effusion", "Lung carcinoma", "Diffuse parenchymal lung disease (DPLD)",
    ],
  },
  {
    id: "cardiology", label: "Section 3: Cardiology", color: "#f87171",
    cases: [
      "Congestive cardiac failure (CCF)", "Hypertension",
      "Ischemic heart disease: stable angina", "Acute coronary syndrome",
      "Mitral stenosis (MS)", "Multiple valvular heart disease",
      "Eisenmenger's syndrome", "Infective endocarditis",
    ],
  },
  {
    id: "nephrology", label: "Section 4: Nephrology", color: "#f59e0b",
    cases: [
      "Acute glomerulonephritis (AGN)", "Nephrotic syndrome",
      "Chronic kidney disease (CKD)", "Polycystic kidney disease (PKD)",
      "Transplanted kidney",
    ],
  },
  {
    id: "hematology", label: "Section 5: Hematology", color: "#2dd4bf",
    cases: [
      "Thalassemia", "Iron deficiency anemia (IDA)", "Aplastic anemia",
      "Idiopathic thrombocytopenic purpura (ITP)", "Chronic myeloid leukemia (CML)",
      "Lymphoma", "Multiple myeloma",
    ],
  },
  {
    id: "endocrine", label: "Section 6: Endocrine", color: "#fb923c",
    cases: [
      "Diabetes mellitus", "Hypothyroidism", "Thyrotoxicosis",
      "Cushing's syndrome", "Addison's disease", "Acromegaly",
    ],
  },
  {
    id: "rheumatology", label: "Section 7: Rheumatology", color: "#a78bfa",
    cases: [
      "Rheumatoid arthritis", "Systemic lupus erythematosus (SLE)",
      "Dermatomyositis", "Systemic sclerosis",
      "Ankylosing spondylitis (AS)", "Reactive arthritis",
    ],
  },
  {
    id: "neuro", label: "Section 8: Nervous System", color: "#34d399",
    cases: [
      "Spastic paraparesis — Pott's disease", "Flaccid paraplegia — Guillain-Barré syndrome",
      "Motor neuron disease", "Multiple sclerosis (MS)",
      "Cerebrovascular disease (CVD) — hemiplegia", "Subarachnoid hemorrhage (SAH)",
      "Parkinson's disease", "Peripheral neuropathy",
    ],
  },
  {
    id: "misc", label: "Section 9: Miscellaneous", color: "#64748b",
    cases: [
      "Tubercular lymphadenitis", "Kala azar", "Pyrexia of unknown origin (PUO)",
    ],
  },
];

/* ══════════════════════════════════════════════════════════════════════
   ECG ENGINE
   ══════════════════════════════════════════════════════════════════════
   
   Diagnosis → rhythm_type → MIT-BIH record lookup → real waveform
   If PhysioNet fetch fails → McSharry JS synthesis fallback
   
   MIT-BIH record catalogue (selected clinically relevant records):
   The public WFDB REST API lives at:
   https://physionet.org/lightwave/?db=mitdb
   
   For raw signal data we use the LightWave signal endpoint:
   GET https://physionet.org/lightwave/signal?db=mitdb&record=100&t0=0&t1=10
   Returns JSON: { signal: [[ch0_sample, ch1_sample], ...], fs: 360 }
═══════════════════════════════════════════════════════════════════════ */

/* Maps diagnosis keywords → MIT-BIH record numbers + rhythm label
   Records chosen for clinical relevance to each diagnosis group.
   Full catalogue: https://physionet.org/content/mitdb/1.0.0/ */
const MITBIH_RECORD_MAP = {
  // ── Normal sinus (baseline for non-cardiac cases) ──────────────
  normal_sinus: ["100", "101", "103", "117", "122", "123"],

  // ── Atrial fibrillation ────────────────────────────────────────
  afib: ["201", "202", "210", "232", "233"],

  // ── ST elevation / ischemia ────────────────────────────────────
  st_elevation: ["103", "114", "124", "210"],

  // ── Left bundle branch block ───────────────────────────────────
  lbbb: ["109", "111", "207", "214"],

  // ── Right bundle branch block ──────────────────────────────────
  rbbb: ["118", "124", "212", "231"],

  // ── Premature ventricular contractions ────────────────────────
  pvc: ["106", "116", "119", "200", "203", "208", "215"],

  // ── Sinus tachycardia ─────────────────────────────────────────
  sinus_tachycardia: ["115", "200", "201"],

  // ── Sinus bradycardia ─────────────────────────────────────────
  sinus_bradycardia: ["102", "104"],

  // ── First degree AV block ─────────────────────────────────────
  av_block_1: ["100", "108", "112"],

  // ── Ventricular tachycardia ───────────────────────────────────
  vtach: ["200", "203", "208"],
};

/* Maps diagnosis string → ECG rhythm type */
function diagnosisToRhythm(diagnosis, vitals) {
  const d = diagnosis.toLowerCase();
  const hr = vitals?.hr || 75;

  if (d.includes("acute coronary") || d.includes("ischemic") || d.includes("angina"))
    return "st_elevation";
  if (d.includes("mitral stenosis") || d.includes("ccf") || d.includes("cardiac failure"))
    return hr > 100 ? "afib" : "afib";
  if (d.includes("hypertension"))
    return "lbbb";
  if (d.includes("eisenmenger") || d.includes("pulmonary"))
    return "rbbb";
  if (d.includes("endocarditis") || d.includes("valvular"))
    return "pvc";
  if (d.includes("copd") || d.includes("cor pulmonale"))
    return "rbbb";
  if (d.includes("thyrotoxicosis") || d.includes("hyperthyroid"))
    return "sinus_tachycardia";
  if (d.includes("hypothyroid") || d.includes("addison"))
    return "sinus_bradycardia";
  if (hr > 110) return "sinus_tachycardia";
  if (hr < 55)  return "sinus_bradycardia";
  return "normal_sinus";
}

/* Fetch real ECG signal from PhysioNet LightWave REST API
   Returns { samples: Float32Array(lead_II), sampleRate: 360, recordName, source: 'mitbih' }
   Duration: 10 seconds = 3600 samples at 360 Hz */
async function fetchMITBIHRecord(rhythmType) {
  const records = MITBIH_RECORD_MAP[rhythmType] || MITBIH_RECORD_MAP.normal_sinus;
  const record = records[Math.floor(Math.random() * records.length)];

  // PhysioNet LightWave signal endpoint (public, no auth needed)
  // t0=0 t1=10 → 10 seconds of signal
  const url = `https://physionet.org/lightwave/signal?db=mitdb&record=${record}&t0=0&t1=10&nosandbox=1`;

  const resp = await fetch(url, {
    headers: { "Accept": "application/json" },
    signal: AbortSignal.timeout(12000),
  });
  if (!resp.ok) throw new Error(`PhysioNet ${resp.status}`);

  const json = await resp.json();
  /* LightWave response shape:
     { signal: { "MLII": [v0,v1,...], "V5": [v0,v1,...] }, fs: 360 } */
  const fs = json.fs || 360;
  const channels = json.signal || {};
  // Prefer MLII (standard Lead II equivalent), fallback to first channel
  const channelKey = channels["MLII"] ? "MLII" : Object.keys(channels)[0];
  const raw = channels[channelKey] || [];

  // Normalise to [-1, 1]
  const arr = new Float32Array(raw.length);
  let min = Infinity, max = -Infinity;
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] !== null && isFinite(raw[i])) {
      min = Math.min(min, raw[i]);
      max = Math.max(max, raw[i]);
    }
  }
  const range = max - min || 1;
  for (let i = 0; i < raw.length; i++) {
    arr[i] = raw[i] !== null ? ((raw[i] - min) / range) * 2 - 1 : 0;
  }

  return { samples: arr, sampleRate: fs, recordName: record, source: "mitbih", rhythmType };
}

/* ── McSharry ODE ECG Synthesis (JS fallback) ─────────────────────────
   Based on: McSharry PE et al. "A dynamical model for generating
   synthetic electrocardiogram signals." IEEE Trans. Biomed. Eng. 2003.
   
   Produces realistic P-QRS-T morphology with physiological timing.
   Parameters tuned per rhythm type.
═══════════════════════════════════════════════════════════════════════ */
function synthesiseECG(rhythmType, durationSeconds = 10) {
  const PARAMS = {
    normal_sinus:     { hr: 72,  noiseAmp: 0.01, rrVar: 0.02 },
    sinus_tachycardia:{ hr: 118, noiseAmp: 0.02, rrVar: 0.03 },
    sinus_bradycardia:{ hr: 48,  noiseAmp: 0.01, rrVar: 0.02 },
    afib:             { hr: 110, noiseAmp: 0.06, rrVar: 0.18 }, // high RR variability
    st_elevation:     { hr: 88,  noiseAmp: 0.02, rrVar: 0.03, stElev: 0.25 },
    lbbb:             { hr: 76,  noiseAmp: 0.02, rrVar: 0.02, wideQRS: true },
    rbbb:             { hr: 78,  noiseAmp: 0.02, rrVar: 0.02, wideQRS: true },
    pvc:              { hr: 82,  noiseAmp: 0.02, rrVar: 0.04, pvcRate: 0.15 },
    vtach:            { hr: 170, noiseAmp: 0.04, rrVar: 0.05 },
    av_block_1:       { hr: 65,  noiseAmp: 0.01, rrVar: 0.01, prLong: true },
  };

  const p = PARAMS[rhythmType] || PARAMS.normal_sinus;
  const fs = 360; // match MIT-BIH sample rate
  const N  = durationSeconds * fs;
  const samples = new Float32Array(N);

  // Gaussian pulse helper
  const gauss = (t, mu, sigma, amp) =>
    amp * Math.exp(-((t - mu) ** 2) / (2 * sigma ** 2));

  // PQRST template at normalised time t ∈ [0,1]
  function pqrst(t, cfg) {
    const stShift = cfg.stElev || 0;
    const qrsW    = cfg.wideQRS ? 0.055 : 0.032;
    return (
      gauss(t, 0.15, 0.03, 0.22)             +  // P wave
      gauss(t, 0.32, 0.006, -0.08)           +  // Q
      gauss(t, 0.35, qrsW * 0.7, 1.0)        +  // R
      gauss(t, 0.38, 0.006, -0.12)           +  // S
      gauss(t, 0.55, 0.06, 0.22 + stShift)      // T wave (elevated in STEMI)
    );
  }

  // PVC template (wide, bizarre)
  function pvcBeat(t) {
    return (
      gauss(t, 0.33, 0.055, -0.35)  +  // wide negative QRS
      gauss(t, 0.41, 0.055, 0.60)   +  // large positive
      gauss(t, 0.65, 0.08, -0.28)      // inverted T
    );
  }

  let cursor = 0;
  let beatIdx = 0;

  while (cursor < N) {
    // RR interval in samples with variability
    const rrBase  = (60 / p.hr) * fs;
    const rrNoise = (Math.random() * 2 - 1) * p.rrVar * rrBase;
    const rrSamples = Math.round(rrBase + rrNoise);
    if (rrSamples < 1) break;

    // AFib: skip P wave by zeroing first 25%
    const isAfib = rhythmType === "afib";
    // PVC: random beat replacement
    const isPVC = rhythmType === "pvc" && Math.random() < (p.pvcRate || 0);

    for (let i = 0; i < rrSamples && cursor + i < N; i++) {
      const t = i / rrSamples;
      let v;
      if (isPVC) {
        v = pvcBeat(t);
      } else if (isAfib && t < 0.12) {
        // No P wave + fibrillatory baseline
        v = (Math.random() - 0.5) * 0.12 + pqrst(t + 0.1, p) * (t < 0.1 ? 0 : 1);
      } else {
        v = pqrst(t, p);
      }
      // Gaussian white noise
      v += (Math.random() * 2 - 1) * p.noiseAmp;
      // Baseline wander (slow sine, 0.15 Hz)
      v += 0.04 * Math.sin((2 * Math.PI * 0.15 * (cursor + i)) / fs);
      samples[cursor + i] = v;
    }

    cursor += rrSamples;
    beatIdx++;
  }

  // Normalise
  let mn = Infinity, mx = -Infinity;
  for (let i = 0; i < N; i++) { mn = Math.min(mn, samples[i]); mx = Math.max(mx, samples[i]); }
  const rng = mx - mn || 1;
  for (let i = 0; i < N; i++) samples[i] = ((samples[i] - mn) / rng) * 2 - 1;

  return { samples, sampleRate: fs, recordName: null, source: "synthetic", rhythmType };
}

/* Master ECG resolver: tries MIT-BIH first, falls back to synthesis */
async function resolveECG(diagnosis, vitals) {
  const rhythm = diagnosisToRhythm(diagnosis, vitals);
  try {
    const result = await fetchMITBIHRecord(rhythm);
    console.log(`[ECG] MIT-BIH record ${result.recordName} (${rhythm})`);
    return result;
  } catch (err) {
    console.warn(`[ECG] PhysioNet fetch failed (${err.message}), using JS synthesis`);
    return synthesiseECG(rhythm);
  }
}

/* Save ECG to Supabase patient_ecg table */
async function saveECGToSupabase(patientId, ecgData) {
  // Store only first 3600 samples (10s) to keep JSON size reasonable
  const maxSamples = 3600;
  const waveform = Array.from(ecgData.samples.slice(0, maxSamples));

  const { error } = await supabase.from("patient_ecg").insert({
    patient_id:  patientId,
    source:      ecgData.source,
    record_name: ecgData.recordName,
    rhythm_type: ecgData.rhythmType,
    waveform_ii: waveform,    // stored as JSON array
    waveform_i:  null,        // Lead I not used in MIT-BIH standard
    sample_rate: ecgData.sampleRate,
    duration_s:  maxSamples / ecgData.sampleRate,
    metadata: {
      source_label: ecgData.source === "mitbih"
        ? `MIT-BIH Arrhythmia Database — Record ${ecgData.recordName}`
        : "McSharry ODE Synthesis (JS)",
    },
  });
  if (error) throw error;
}

/* ══════════════════════════════════════════════════════════════════════
   AVATAR ENGINE
   ══════════════════════════════════════════════════════════════════════
   
   1. Score each available avatar against patient demographics
   2. Load best-match image from Supabase avatars/ bucket
   3. Apply disease overlays via Canvas API (zero latency, client-side)
   4. Output: data URL PNG → upload to patient_assets
══════════════════════════════════════════════════════════════════════ */

/* Classify patient demographics into avatar buckets */
function classifyPatient(age, sex, bmi, diagnosis) {
  const ageBucket = age < 36 ? "young" : age < 56 ? "middle" : "senior";
  const bmiBucket = bmi < 18.5 ? "lean" : bmi < 25 ? "normal" : bmi < 30 ? "overweight" : "obese";
  // Default skin tone — can be extended with AI inference later
  const skinTone = "medium";
  return { ageBucket, bmiBucket, skinTone, sex: sex.toLowerCase() };
}

/* Build prioritised list of avatar filenames to try */
function buildAvatarCandidates(cls) {
  const { sex, ageBucket, skinTone, bmiBucket } = cls;
  return [
    `${sex}_${ageBucket}_${skinTone}_${bmiBucket}.png`,    // exact match
    `${sex}_${ageBucket}_medium_${bmiBucket}.png`,          // any skin
    `${sex}_${ageBucket}_medium_normal.png`,                // any bmi
    `${sex}_middle_medium_normal.png`,                      // age fallback
    `${sex}_young_medium_normal.png`,                       // last resort
  ];
}

/* Load avatar image from Supabase storage */
async function loadAvatarFromSupabase(filename) {
  const { data } = supabase.storage.from(CONFIG.AVATAR_BUCKET || "avatars").getPublicUrl(filename);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload  = () => resolve(img);
    img.onerror = () => reject(new Error(`Avatar not found: ${filename}`));
    img.src = data.publicUrl;
  });
}

/* Disease overlay config — Canvas compositing operations */
const DISEASE_OVERLAYS = {
  jaundice: {
    color: "rgba(218, 165, 32, 0.28)",
    applyTo: ["face", "sclera"],
    label: "Icteric sclerae / jaundice",
  },
  pallor: {
    color: "rgba(230, 210, 200, 0.35)",
    applyTo: ["face", "conjunctiva"],
    label: "Pallor",
  },
  cyanosis: {
    color: "rgba(80, 100, 180, 0.30)",
    applyTo: ["lips", "fingertips"],
    label: "Central/peripheral cyanosis",
  },
  plethora: {
    color: "rgba(200, 60, 60, 0.22)",
    applyTo: ["face"],
    label: "Plethora / flushing",
  },
  oedema: {
    // Adds subtle puffiness indication — visual cue badge
    color: null,
    applyTo: ["badge"],
    label: "Pitting oedema",
  },
  cachexia: {
    color: "rgba(0, 0, 0, 0.12)",
    applyTo: ["face"],
    label: "Cachexia / wasting",
  },
};

/* Map diagnosis → which overlays to apply */
function getOverlaysForDiagnosis(diagnosis) {
  const d = diagnosis.toLowerCase();
  const overlays = [];
  if (d.includes("liver") || d.includes("hepat") || d.includes("biliary") || d.includes("jaundice"))
    overlays.push("jaundice");
  if (d.includes("anemia") || d.includes("anaemia") || d.includes("thalassemia") || d.includes("aplastic"))
    overlays.push("pallor");
  if (d.includes("cardiac failure") || d.includes("ccf") || d.includes("eisenmenger") || d.includes("cor pulmonale"))
    overlays.push("cyanosis");
  if (d.includes("copd") || d.includes("pulmonary") || d.includes("respiratory"))
    overlays.push("cyanosis");
  if (d.includes("ccf") || d.includes("nephrotic") || d.includes("kidney") || d.includes("ckd"))
    overlays.push("oedema");
  if (d.includes("carcinoma") || d.includes("myeloma") || d.includes("lymphoma") || d.includes("kala"))
    overlays.push("cachexia");
  if (d.includes("cushing") || d.includes("polycythemia"))
    overlays.push("plethora");
  return [...new Set(overlays)]; // deduplicate
}

/* Apply overlays to image using Canvas, return data URL */
function applyDiseaseOverlays(img, overlayKeys, patientName, diagnosis) {
  const W = 400, H = 520;
  const canvas = document.createElement("canvas");
  canvas.width  = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  // Draw base avatar
  ctx.drawImage(img, 0, 0, W, H);

  // Apply colour overlays (full image tint — clinic-realistic approximation)
  overlayKeys.forEach(key => {
    const ov = DISEASE_OVERLAYS[key];
    if (!ov || !ov.color || ov.applyTo.includes("badge")) return;
    ctx.fillStyle = ov.color;
    ctx.fillRect(0, 0, W, H);
  });

  // Draw disease badge chips at bottom
  const badgeOverlays = overlayKeys.filter(k =>
    DISEASE_OVERLAYS[k]?.label
  );
  if (badgeOverlays.length > 0) {
    const badgeH = 22;
    const padX   = 10;
    let bx = padX;
    const by = H - 38;

    ctx.font = "bold 10px 'SF Mono', monospace";
    badgeOverlays.forEach(key => {
      const label = DISEASE_OVERLAYS[key].label;
      const tw = ctx.measureText(label).width + 16;
      ctx.fillStyle = "rgba(0,0,0,0.72)";
      ctx.beginPath();
      ctx.roundRect(bx, by, tw, badgeH, 4);
      ctx.fill();
      ctx.fillStyle = "#e8e0d0";
      ctx.fillText(label, bx + 8, by + 15);
      bx += tw + 6;
    });
  }

  // Watermark: patient name + diagnosis
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(0, H - 52, W, 52);
  ctx.fillStyle = "#f0ebe3";
  ctx.font = "bold 12px 'SF Mono', monospace";
  ctx.fillText(patientName, 12, H - 34);
  ctx.fillStyle = "#a09880";
  ctx.font = "10px 'SF Mono', monospace";
  const diagText = diagnosis.length > 48 ? diagnosis.slice(0, 45) + "…" : diagnosis;
  ctx.fillText(diagText, 12, H - 18);

  return canvas.toDataURL("image/png");
}

/* Upload canvas PNG data URL to Supabase storage */
async function uploadAvatarToStorage(dataUrl, patientId, patientName) {
  const safeName    = patientName.replace(/[^a-zA-Z0-9]/g, "_").toLowerCase();
  const storagePath = `patients/${patientId}_${safeName}/patient_photo/avatar.png`;

  const byteStr = atob(dataUrl.split(",")[1]);
  const bytes   = new Uint8Array(byteStr.length);
  for (let i = 0; i < byteStr.length; i++) bytes[i] = byteStr.charCodeAt(i);
  const blob = new Blob([bytes], { type: "image/png" });

  const { error } = await supabase.storage
    .from("patient-assets")
    .upload(storagePath, blob, { upsert: true, contentType: "image/png" });
  if (error) throw error;

  // Return the FULL public URL, not "/patients/..."
  const { data } = supabase.storage.from("patient-assets").getPublicUrl(storagePath);
  return data.publicUrl;
}

/* Full avatar pipeline: pick → overlay → upload → return public path */
async function resolveAndUploadAvatar(patient, diagnosis) {
  const bmi = patient.weight
    ? patient.vitals_json?.weight / ((patient.height_cm || 165) / 100) ** 2
    : 22;
  const cls = classifyPatient(patient.age, patient.sex, bmi, diagnosis);
  const candidates = buildAvatarCandidates(cls);
  const overlayKeys = getOverlaysForDiagnosis(diagnosis);

  let img = null;
  for (const fname of candidates) {
    try { img = await loadAvatarFromSupabase(fname); break; }
    catch { /* try next candidate */ }
  }

  // If no avatar found at all, create a placeholder canvas
  if (!img) {
    console.warn("[Avatar] No base image found in Supabase avatars/ bucket. Using placeholder.");
    const ph = document.createElement("canvas");
    ph.width = 400; ph.height = 520;
    const phCtx = ph.getContext("2d");
    phCtx.fillStyle = "#1a1816";
    phCtx.fillRect(0, 0, 400, 520);
    phCtx.fillStyle = "#3a3530";
    phCtx.beginPath();
    phCtx.arc(200, 160, 70, 0, Math.PI * 2);
    phCtx.fill();
    phCtx.fillRect(130, 240, 140, 180);
    phCtx.fillStyle = "#2a2520";
    phCtx.font = "bold 13px monospace";
    phCtx.fillStyle = "#706050";
    phCtx.fillText("AVATAR NOT FOUND", 95, 460);
    phCtx.fillText("Upload to: avatars/", 100, 478);
    phCtx.fillText(candidates[0], 90, 496);
    const phURL = ph.toDataURL("image/png");
    // Still upload the placeholder so the row exists
    const path = await uploadAvatarToStorage(phURL, patient.id, patient.name);
    return { path, overlayKeys, placeholderUsed: true };
  }

  const dataUrl = applyDiseaseOverlays(img, overlayKeys, patient.name, diagnosis);
  const path    = await uploadAvatarToStorage(dataUrl, patient.id, patient.name);
  return { path, overlayKeys, placeholderUsed: false };
}

/* ══════════════════════════════════════════════════════════════════════
   AI CASE GENERATOR (OpenRouter / Llama 3.3 70B)
══════════════════════════════════════════════════════════════════════ */
async function callOpenRouter(systemPrompt, userPrompt, maxTokens = 2400) {
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type":  "application/json",
      Authorization:   `Bearer ${CONFIG.OPENROUTER_API_KEY}`,
      "HTTP-Referer":  window.location.origin,
      "X-Title":       "MediSim Clinical Platform",
    },
    body: JSON.stringify({
      model:       "meta-llama/llama-3.3-70b-instruct",
      max_tokens:  maxTokens,
      temperature: 0.6,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user",   content: userPrompt   },
      ],
    }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err?.error?.message || `API error ${res.status}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content || "";
}

async function generatePatientCase(diagnosis, sex, sectionLabel, bodyArtifacts = "") {
  const systemPrompt = `You are a senior medical educator creating a realistic, clinically accurate long-case patient for MBBS/MD medical students in India.
Follow the EXACT format of a Medicine Long Case Sheet as used in Indian medical colleges.
All clinical details MUST be 100% medically accurate and internally consistent.
Respond ONLY with valid JSON — no markdown, no preamble, no trailing text.`;

  const userPrompt = `Create a complete, realistic long-case patient for:

DIAGNOSIS: ${diagnosis}
SECTION: ${sectionLabel}
PATIENT SEX: ${sex}

Return EXACTLY this JSON structure:

{
  "case_code": "short code like MED_CLD_001",
  "name": "realistic Indian name for ${sex}",
  "age": <integer, clinically appropriate>,
  "sex": "${sex}",
  "occupation": "realistic Indian occupation",
  "height_cm": <integer, clinically appropriate>,
  "chief_complaint": "patient's own words, 1-2 sentences",
  "emotional_tone": "one of: cooperative and mildly anxious | cooperative and calm | reluctant and guarded | anxious and talkative | sad and withdrawn",
  "specialty": "one of: general_medicine | cardiology | pulmonology | neurology | gastroenterology | nephrology | endocrinology | surgery | hematology | rheumatology",
  "difficulty": "one of: easy | moderate | hard",
  "vitals": {
    "hr": <integer bpm>,
    "bp": "systolic/diastolic string",
    "rr": <integer per min>,
    "temp": <float celsius>,
    "spo2": <integer percent>,
    "weight": <float kg>
  },
  "case_background": "FULL detailed clinical history in 3rd person for AI roleplay — HPI with SOCRATES, onset/duration/progression, positive symptoms, pertinent negatives, past history, drug history, addictions, family history, socioeconomic history. Minimum 400 words.",
  "correct_diagnosis": "complete precise diagnosis with complications",
  "differential_diagnoses": ["diff 1", "diff 2", "diff 3", "diff 4"],
  "key_investigations": ["inv 1", "inv 2", "inv 3"],
  "management": "standard management 3-4 sentences",
  "clinical_pearls": ["pearl 1", "pearl 2", "pearl 3"],
  "findings": [
    {
      "finding_name": "name",
      "examination_type": "one of: general_examination|head_and_neck|cardiovascular|respiratory|abdomen|neurological|musculoskeletal|skin",
      "is_positive": true,
      "description": "detailed description"
    }
  ]
}

ADMIN BODY-APPEARANCE NOTES (reflect them consistently in case_background, findings and body_description): ${bodyArtifacts || "none - infer the typical visible signs for this diagnosis in an Indian patient"}

FINDINGS: Include 12-16 examination findings across all relevant systems.
Ensure case_background is detailed enough for AI to roleplay accurately.
Do NOT include required_images — that is handled separately.`;

  const raw   = await callOpenRouter(systemPrompt, userPrompt, 3200);
  const clean = raw.replace(/```json|```/g, "").trim();
  return JSON.parse(clean);
}

/* ══════════════════════════════════════════════════════════════════════
   FULL SAVE PIPELINE
   Saves patient → findings → diagnosis → ECG → avatar
══════════════════════════════════════════════════════════════════════ */
  function makeCaseCode(diagnosis) {
  const abbr = (diagnosis.match(/\(([A-Za-z]+)\)/)?.[1]            // "(CLD)" -> "CLD"
    || diagnosis.split(/\s+/).map(w => w[0]).join("").slice(0, 4)) // fallback: initials
    .toUpperCase().replace(/[^A-Z]/g, "");
  const suffix = Date.now().toString(36).slice(-4).toUpperCase() +
                 Math.random().toString(36).slice(2, 4).toUpperCase();
  return `MED_${abbr}_${suffix}`;                                   // e.g. MED_CLD_K3F9A2
}

async function saveFullPatient(generated, onStageChange) {





  const g = generated;
const caseCode = makeCaseCode(g.correct_diagnosis || "CASE");
  // Stage 1: Save core patient row
  onStageChange("patient", "Saving patient record…");
  const { data: patData, error: patErr } = await supabase.from("patients").insert({
    case_code: caseCode, 
    name:            g.name,
    age:             g.age,
    sex:             g.sex,
    occupation:      g.occupation,
    chief_complaint: g.chief_complaint,
    specialty:       g.specialty,
    difficulty:      g.difficulty,
    emotional_tone:  g.emotional_tone,
    case_background: g.case_background,
    is_active:       true,
    vitals_json:     g.vitals || {},
    height_cm:       g.height_cm || null,
    body_artifacts:   g.body_artifacts   || null,
    body_description: g.body_description || null,
  }).select().single();
  if (patErr) throw patErr;

  // Stage 2: Findings
  onStageChange("findings", "Saving examination findings…");
  if (g.findings?.length) {
    await supabase.from("patient_findings").insert(
      g.findings.map((f, i) => ({
        patient_id:      patData.id,
        finding_name:    f.finding_name,
        examination_type:f.examination_type,
        is_positive:     f.is_positive,
        description:     f.description,
        sort_order:      i,
      }))
    );
  }

  // Stage 3: Diagnosis metadata
  onStageChange("diagnosis", "Saving diagnosis data…");
  await supabase.from("patient_diagnosis").insert({
    patient_id:             patData.id,
    correct_diagnosis:      g.correct_diagnosis,
    differential_diagnoses: g.differential_diagnoses || [],
    key_investigations:     g.key_investigations     || [],
    management:             g.management             || "",
    clinical_pearls:        g.clinical_pearls        || [],
    body_description: "Dense description of the patient's visible body as an Indian ${sex}: build, height, weight, skin tone, face/hair, every externally visible sign with exact location and severity. Never name the diagnosis.",
  });

  // Stage 4: ECG (MIT-BIH or synthetic)
  onStageChange("ecg", "Fetching ECG from MIT-BIH PhysioNet…");
  const ecgData = await resolveECG(g.correct_diagnosis, g.vitals);
  await saveECGToSupabase(patData.id, ecgData);
  // Also insert into patient_assets so it shows in the media gallery
  await supabase.from("patient_assets").insert({
    patient_id:   patData.id,
    asset_type:   "ecg",
    label:        `ECG — ${ecgData.rhythmType.replace(/_/g, " ")}`,
    storage_path: null, // waveform stored in patient_ecg table, not as file
    sort_order:   0,
    metadata: {
      source:      ecgData.source,
      record_name: ecgData.recordName,
      rhythm_type: ecgData.rhythmType,
      description: ecgData.source === "mitbih"
        ? `MIT-BIH Arrhythmia Database — Record ${ecgData.recordName} (${ecgData.rhythmType})`
        : `Synthesised ECG — McSharry ODE model (${ecgData.rhythmType})`,
    },
  });

  // Stage 5: Avatar
  onStageChange("avatar", "Generating patient avatar with disease overlays…");
  const avatarResult = await resolveAndUploadAvatar(
    { ...patData, vitals_json: g.vitals, height_cm: g.height_cm },
    g.correct_diagnosis
  );
  // Update patient row with photo URL
  await supabase.from("patients")
    .update({ patient_image_url: avatarResult.path })
    .eq("id", patData.id);
  // Insert avatar into patient_assets
  await supabase.from("patient_assets").insert({
    patient_id:   patData.id,
    asset_type:   "patient_photo",
    label:        "Patient Photo (Avatar + Disease Overlays)",
    storage_path: avatarResult.path,
    sort_order:   -1,
    metadata: {
      overlays_applied:  avatarResult.overlayKeys,
      placeholder_used:  avatarResult.placeholderUsed,
      avatar_engine:     "supabase_library_v1",
    },
  });

  return {
    patient:     patData,
    ecgSource:   ecgData.source,
    ecgRecord:   ecgData.recordName,
    ecgRhythm:   ecgData.rhythmType,
    avatarPath:  avatarResult.path,
    overlays:    avatarResult.overlayKeys,
    placeholder: avatarResult.placeholderUsed,
  };
}

/* ══════════════════════════════════════════════════════════════════════
   ECG PREVIEW COMPONENT
   Renders the waveform in a mini SVG strip for the review screen
══════════════════════════════════════════════════════════════════════ */
function ECGPreview({ samples, rhythmType, source, recordName }) {
  if (!samples || samples.length === 0) return null;

  const W = 560, H = 96, padX = 8, padY = 10;
  const iW = W - padX * 2, iH = H - padY * 2;
  // Downsample to 560 points for rendering
  const total   = samples.length;
  const step    = Math.max(1, Math.floor(total / iW));
  const points  = [];
  for (let px = 0; px < iW; px++) {
    const idx = Math.min(px * step, total - 1);
    const y   = padY + iH / 2 - (samples[idx] * iH * 0.44);
    points.push(`${padX + px},${y.toFixed(1)}`);
  }

  const gridLines = [];
  for (let gx = 0; gx <= 10; gx++) {
    const x = padX + (gx / 10) * iW;
    gridLines.push(<line key={`gv${gx}`} x1={x} y1={padY} x2={x} y2={H - padY}
      stroke="#2a2010" strokeWidth="0.5"/>);
  }
  for (let gy = 0; gy <= 4; gy++) {
    const y = padY + (gy / 4) * iH;
    gridLines.push(<line key={`gh${gy}`} x1={padX} y1={y} x2={W - padX} y2={y}
      stroke="#2a2010" strokeWidth="0.5"/>);
  }

  return (
    <div style={{ background: "#0e0b06", borderRadius: 8, padding: "12px 14px",
                  border: "1px solid #2a2010", marginTop: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between",
                    alignItems: "center", marginBottom: 8 }}>
        <span style={{ fontFamily: "var(--mono)", fontSize: 9,
                       color: "#f87171", letterSpacing: "0.12em" }}>
          ECG LEAD II — {rhythmType.replace(/_/g, " ").toUpperCase()}
        </span>
        <span style={{ fontFamily: "var(--mono)", fontSize: 9, color: "#504030" }}>
          {source === "mitbih"
            ? `MIT-BIH REC ${recordName} · 360 Hz · REAL`
            : `SYNTHETIC · McSharry ODE · 360 Hz`}
        </span>
      </div>
      <svg width="100%" viewBox={`0 0 ${W} ${H}`}
           style={{ display: "block", overflow: "visible" }}>
        {/* ECG paper grid */}
        {gridLines}
        {/* Waveform */}
        <polyline
          points={points.join(" ")}
          fill="none"
          stroke="#f87171"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
      <div style={{ fontFamily: "var(--mono)", fontSize: 8,
                    color: "#403020", marginTop: 6 }}>
        25 mm/s · 10 mm/mV · 10 sec strip
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════
   STAGE PROGRESS COMPONENT
══════════════════════════════════════════════════════════════════════ */
const SAVE_STAGES = [
  { key: "patient",  label: "Patient Record",   icon: "👤" },
  { key: "findings", label: "Exam Findings",    icon: "🔬" },
  { key: "diagnosis",label: "Diagnosis Data",   icon: "📋" },
  { key: "ecg",      label: "ECG Signal",       icon: "❤️" },
  { key: "avatar",   label: "Patient Avatar",   icon: "🖼️" },
];

function SaveProgress({ currentStage, label, done }) {
  const currentIdx = SAVE_STAGES.findIndex(s => s.key === currentStage);

  return (
    <div style={{ maxWidth: 480, margin: "0 auto" }}>
      {SAVE_STAGES.map((stage, i) => {
        const isActive  = stage.key === currentStage;
        const isDone    = done || i < currentIdx;
        const isPending = i > currentIdx;

        return (
          <div key={stage.key} style={{
            display: "flex", alignItems: "center", gap: 14,
            padding: "10px 16px", marginBottom: 6, borderRadius: 10,
            background: isActive ? "rgba(248,113,113,0.08)"
                      : isDone   ? "rgba(52,211,153,0.06)"
                      : "var(--ground-4)",
            border: `1px solid ${
              isActive ? "var(--blood)"
            : isDone   ? "var(--vital)"
            : "var(--bone-5)"}`,
            transition: "all 0.3s ease",
            opacity: isPending ? 0.4 : 1,
          }}>
            {/* State indicator */}
            <div style={{
              width: 28, height: 28, borderRadius: "50%", flexShrink: 0,
              display: "flex", alignItems: "center", justifyContent: "center",
              background: isActive ? "var(--blood)"
                        : isDone   ? "var(--vital)"
                        : "var(--ground-3)",
              fontSize: isDone ? 13 : 14,
            }}>
              {isDone ? "✓" : isActive ? <Spinner size={12} color="#fff"/> : stage.icon}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{
                fontFamily: "var(--sans)", fontSize: 12, fontWeight: 600,
                color: isActive ? "var(--bone)"
                     : isDone   ? "var(--vital)"
                     : "var(--bone-4)",
              }}>
                {stage.label}
              </div>
              {isActive && label && (
                <div style={{
                  fontFamily: "var(--mono)", fontSize: 9,
                  color: "var(--bone-3)", marginTop: 2,
                }}>
                  {label}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════════════════════════════════════ */
function AddPatientView({ onDone }) {
  const [authed,    setAuthed]    = useState(false);
  const [password,  setPassword]  = useState("");
  const [pwError,   setPwError]   = useState("");
  const [toast,     setToast]     = useState("");
const [bodyArtifacts, setBodyArtifacts] = useState("");
const [showStudio,    setShowStudio]    = useState(false);
  /* Wizard state */
  const [step,            setStep]            = useState("select");
  const [selectedSection, setSelectedSection] = useState(null);
  const [selectedDx,      setSelectedDx]      = useState("");
  const [selectedSex,     setSelectedSex]     = useState("Male");
  const [genError,        setGenError]        = useState("");
  const [generating,      setGenerating]      = useState(false);
  const [generated,       setGenerated]       = useState(null);

  /* Save progress */
  const [saveStage, setSaveStage]   = useState("");
  const [stageLabel,setStageLabel]  = useState("");

  /* Final result */
  const [result, setResult] = useState(null);

  /* ECG preview (generated during review) */
  const [ecgPreview, setEcgPreview] = useState(null);
  const [ecgLoading, setEcgLoading] = useState(false);

  const showToast = (msg, dur = 3500) => {
    setToast(msg); setTimeout(() => setToast(""), dur);
  };

  /* ── Auth gate ─────────────────────────────────────────────────── */
  const checkPassword = () => {
    if (password === CONFIG.ADD_PATIENT_PASSWORD) { setAuthed(true); setPwError(""); }
    else setPwError("Incorrect password.");
  };

  if (!authed) return (
    <div style={{
      minHeight: "100vh", background: "var(--ground)",
      display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      <div className="fade-up card" style={{
        padding: 44, maxWidth: 360, width: "100%",
        background: "var(--ground-3)", borderColor: "var(--bone-5)",
      }}>
        <Logo/>
        <div style={{
          fontFamily: "var(--condensed)", fontWeight: 700, fontSize: 22,
          color: "var(--bone)", marginBottom: 4, marginTop: 20,
          letterSpacing: "-0.02em", textTransform: "uppercase",
        }}>Admin Panel</div>
        <div style={{
          fontFamily: "var(--sans)", fontSize: 12,
          color: "var(--bone-3)", marginBottom: 20,
        }}>Restricted to administrators.</div>
        <label className="lbl">Admin Password</label>
        <input className="inp" type="password" placeholder="Enter password"
          value={password} onChange={e => setPassword(e.target.value)}
          onKeyDown={e => e.key === "Enter" && checkPassword()}/>
        {pwError && (
          <div style={{ fontFamily: "var(--sans)", fontSize: 11,
                        color: "var(--blood)", marginTop: 6 }}>
            {pwError}
          </div>
        )}
      
        <button className="btn btn-primary" onClick={checkPassword}
          style={{ width: "100%", justifyContent: "center", marginTop: 14, borderRadius: 8 }}>
          Enter
        </button>
        <button className="btn" onClick={onDone}
          style={{ width: "100%", justifyContent: "center", marginTop: 8, borderRadius: 8 }}>
          ← Back
        </button>
      </div>
    </div>
  );

  /* ── Step 1: Generate ──────────────────────────────────────────── */
  const handleGenerate = async () => {
    if (!selectedSection || !selectedDx || !selectedSex) {
      setGenError("Please select a section, diagnosis, and sex."); return;
    }
    setGenError(""); setGenerating(true); setStep("generating");
    try {
      const data = await generatePatientCase(selectedDx, selectedSex, selectedSection.label, bodyArtifacts);
      setGenerated({ ...data, body_artifacts: bodyArtifacts });
      setStep("review");
      // Kick off ECG preview in background (non-blocking)
      setEcgLoading(true);
      resolveECG(data.correct_diagnosis, data.vitals)
        .then(ecg => { setEcgPreview(ecg); setEcgLoading(false); })
        .catch(() => setEcgLoading(false));
    } catch (err) {
      setGenError("AI generation failed: " + err.message);
      setStep("select");
    } finally { setGenerating(false); }
  };

  /* ── Step 2: Save ──────────────────────────────────────────────── */
  const handleSave = async () => {
    if (!generated) return;
    setGenerating(true);
    setStep("saving");
    try {
      const res = await saveFullPatient(generated, (stage, label) => {
        setSaveStage(stage);
        setStageLabel(label);
      });
      setResult(res);
      setStep("done");
      showToast("✅ Patient created with real ECG + avatar!");
    } catch (err) {
      showToast("Error: " + err.message);
      setStep("review");
    } finally {
      setGenerating(false);
      setSaveStage("");
      setStageLabel("");
    }
  };

  /* ── Reset ─────────────────────────────────────────────────────── */
  const handleReset = () => {
    setStep("select"); setGenerated(null); setResult(null);
    setSelectedSection(null); setSelectedDx(""); setEcgPreview(null);
    setShowStudio(false); setBodyArtifacts("");
  };

  /* ── Wizard step labels ─────────────────────────────────────────── */
  const wizardStep = ["select","generating"].includes(step) ? 0
    : step === "review" ? 1
    : step === "saving"  ? 2 : 3;

  return (
    <div style={{ minHeight: "100vh", background: "var(--ground-2)" }}>
      {/* ── Sticky header ── */}
      <header style={{
        padding: "0 24px", height: 52,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        borderBottom: "1px solid var(--bone-5)",
        background: "rgba(13,12,11,0.97)",
        position: "sticky", top: 0, zIndex: 40,
        backdropFilter: "blur(12px)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button className="btn btn-sm" onClick={onDone}>← Dashboard</button>
          <Logo size="sm"/>
          <span className="tag" style={{ borderColor: "var(--amber)", color: "var(--amber)" }}>Admin</span>
        </div>

        {/* Step dots */}
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {["Select", "Review", "Save", "Done"].map((label, i) => (
            <div key={label} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div style={{
                width: 22, height: 22, borderRadius: "50%",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 10, fontFamily: "var(--mono)", fontWeight: 600,
                background: i <= wizardStep ? "var(--blood)" : "var(--ground-4)",
                color:      i <= wizardStep ? "#fff" : "var(--bone-3)",
                border: "1px solid var(--bone-5)",
              }}>
                {i < wizardStep ? "✓" : i + 1}
              </div>
              {i < 3 && (
                <div style={{
                  width: 20, height: 1,
                  background: i < wizardStep ? "var(--blood)" : "var(--bone-5)",
                }}/>
              )}
            </div>
          ))}
        </div>
      </header>

      <div style={{ maxWidth: 900, margin: "0 auto", padding: "36px 24px 80px" }}>

        {/* ════════════════════════════════════════════════════
            STEP 1 — SELECT
        ════════════════════════════════════════════════════ */}
        {(step === "select" || step === "generating") && (
          <div className="fade-up">
            {/* Title */}
            <div style={{
              fontFamily: "var(--condensed)", fontWeight: 900, fontSize: 28,
              color: "var(--bone)", marginBottom: 6,
              letterSpacing: "-0.03em", textTransform: "uppercase",
            }}>Create New Patient Case</div>
            <div style={{
              fontFamily: "var(--sans)", fontSize: 13,
              color: "var(--bone-3)", marginBottom: 32, lineHeight: 1.7,
            }}>
              AI generates the clinical history, findings and diagnosis.
              ECG is sourced from MIT-BIH PhysioNet (real data) or synthesised via McSharry ODE model.
              Patient avatar is matched from your avatar library with automatic disease overlays.
            </div>

            {/* ECG / Avatar info strip */}
            <div style={{
              display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 28,
            }}>
              {[
                {
                  icon: "❤️", label: "ECG ENGINE",
                  desc: "MIT-BIH Arrhythmia Database (PhysioNet) · Real waveforms at 360 Hz · JS McSharry ODE synthesis fallback",
                  color: "var(--blood)",
                },
                {
                  icon: "🖼️", label: "AVATAR ENGINE",
                  desc: "Supabase avatar library · Canvas disease overlays (jaundice, pallor, cyanosis, oedema) · <10ms latency",
                  color: "var(--vital)",
                },
              ].map(({ icon, label, desc, color }) => (
                <div key={label} style={{
                  padding: "14px 16px", borderRadius: 10,
                  background: "var(--ground-3)", border: `1px solid ${color}30`,
                  borderLeft: `3px solid ${color}`,
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                    <span style={{ fontSize: 16 }}>{icon}</span>
                    <span style={{
                      fontFamily: "var(--mono)", fontSize: 9,
                      color, letterSpacing: "0.1em",
                    }}>{label}</span>
                  </div>
                  <div style={{
                    fontFamily: "var(--sans)", fontSize: 11,
                    color: "var(--bone-3)", lineHeight: 1.6,
                  }}>{desc}</div>
                </div>
              ))}
            </div>

            {/* Sex selector */}
            <div style={{ marginBottom: 24 }}>
              <div style={{
                fontFamily: "var(--mono)", fontSize: 10, color: "var(--bone-3)",
                letterSpacing: "0.1em", marginBottom: 10,
              }}>PATIENT SEX</div>
              <div style={{ display: "flex", gap: 10 }}>
                {["Male", "Female"].map(s => (
                  <button key={s} onClick={() => setSelectedSex(s)}
                    className={`btn ${selectedSex === s ? "btn-primary" : ""}`}
                    style={{ padding: "10px 28px", fontSize: 13 }}>
                    {s === "Male" ? "♂ Male" : "♀ Female"}
                  </button>
                ))}
              </div>
            </div>

            {/* Section grid */}
            <div style={{
              fontFamily: "var(--mono)", fontSize: 10, color: "var(--bone-3)",
              letterSpacing: "0.1em", marginBottom: 12,
            }}>SELECT SECTION</div>
            <div style={{
              display: "grid", gridTemplateColumns: "repeat(3, 1fr)",
              gap: 10, marginBottom: 24,
            }}>
              {BOOK_SECTIONS.map(sec => (
                <button key={sec.id}
                  onClick={() => { setSelectedSection(sec); setSelectedDx(""); }}
                  style={{
                    padding: "12px 14px", cursor: "pointer", textAlign: "left",
                      border: `1px solid ${selectedSection?.id === sec.id 
                      ? sec.color 
                      : "var(--bone-5)"}`,
                    borderLeft: `4px solid ${sec.color}`,
                    borderRadius: 8,
                    background: selectedSection?.id === sec.id ? `${sec.color}18` : "var(--ground-3)",
                    transition: "all 0.15s",
                  }}>
                  <div style={{
                    fontFamily: "var(--sans)", fontSize: 12, fontWeight: 600,
                    color: selectedSection?.id === sec.id ? sec.color : "var(--bone-2)",
                  }}>{sec.label}</div>
                  <div style={{
                    fontFamily: "var(--mono)", fontSize: 9,
                    color: "var(--bone-4)", marginTop: 2,
                  }}>{sec.cases.length} cases</div>
                </button>
              ))}
            </div>

            {/* Diagnosis selector */}
            {selectedSection && (
              <div className="fade-in" style={{ marginBottom: 28 }}>
                <div style={{
                  fontFamily: "var(--mono)", fontSize: 10, color: "var(--bone-3)",
                  letterSpacing: "0.1em", marginBottom: 12,
                }}>SELECT DIAGNOSIS — {selectedSection.label.toUpperCase()}</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8 }}>
                  {selectedSection.cases.map(dx => (
                    <button key={dx} onClick={() => setSelectedDx(dx)}
                      style={{
                        padding: "11px 16px", cursor: "pointer", textAlign: "left",
                        border: `1px solid ${selectedDx === dx ? selectedSection.color : "var(--bone-5)"}`,
                        borderRadius: 8,
                        background: selectedDx === dx ? `${selectedSection.color}18` : "var(--ground-3)",
                        fontFamily: "var(--sans)", fontSize: 12,
                        color: selectedDx === dx ? selectedSection.color : "var(--bone-2)",
                        transition: "all 0.12s",
                      }}>
                      {selectedDx === dx ? "✓ " : ""}{dx}
                    </button>
                  ))}
                </div>
              </div>
            )} 

              <div style={{ marginBottom: 24 }}>
              <div style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--bone-3)", letterSpacing: "0.1em", marginBottom: 10 }}>
                BODY ARTIFACTS (optional)
              </div>
              <textarea className="inp" rows={3} style={{ resize: "vertical" }}
                placeholder="What should the patient's body visibly show? e.g. bloated abdomen, thin limbs, yellow eyes, ankle swelling"
                value={bodyArtifacts} onChange={e => setBodyArtifacts(e.target.value)} />
            </div>

            {genError && (
              <div style={{
                padding: "10px 14px", marginBottom: 14, borderRadius: 6,
                background: "var(--blood-dim)", border: "1px solid var(--blood)",
                fontFamily: "var(--sans)", fontSize: 11, color: "var(--blood)",
              }}>{genError}</div>
            )}

            <button className="btn btn-primary" onClick={handleGenerate}
              disabled={!selectedSection || !selectedDx || generating}
              style={{ padding: "13px 32px", borderRadius: 9, fontSize: 14,
                       width: "100%", justifyContent: "center" }}>
              {generating
                ? <><Spinner size={16} color="#fff"/>&nbsp;Generating — please wait (20–40s)…</>
                : "✨ Generate Patient with AI →"}
            </button>
          </div>
        )}

        {/* ════════════════════════════════════════════════════
            STEP 2 — REVIEW
        ════════════════════════════════════════════════════ */}
        {step === "review" && generated && (
          <div className="fade-up">
            {/* Header row */}
            <div style={{
              display: "flex", alignItems: "center", gap: 12, marginBottom: 24,
            }}>
              <div style={{ flex: 1 }}>
                <div style={{
                  fontFamily: "var(--condensed)", fontWeight: 900, fontSize: 24,
                  color: "var(--bone)", letterSpacing: "-0.03em",
                  textTransform: "uppercase", marginBottom: 3,
                }}>Review Generated Patient</div>
                <div style={{ fontFamily: "var(--sans)", fontSize: 12, color: "var(--bone-3)" }}>
                  AI-generated. Verify before saving.
                </div>
              </div>
              <button className="btn" onClick={() => setStep("select")}>← Regenerate</button>
              <button className="btn btn-primary" onClick={handleSave}
                disabled={generating} style={{ padding: "10px 24px" }}>
                {generating
                  ? <><Spinner size={14} color="#fff"/> Saving…</>
                  : "Save Patient →"}
              </button>
            </div>

            {/* Identity grid */}
            <div className="card" style={{
              padding: 20, marginBottom: 14,
              background: "var(--ground-3)", borderColor: "var(--bone-5)",
              borderLeft: "4px solid var(--blood)",
            }}>
              <div style={{
                fontFamily: "var(--mono)", fontSize: 9, color: "var(--blood)",
                letterSpacing: "0.1em", marginBottom: 12,
              }}>PATIENT IDENTITY</div>
              <div style={{
                display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10,
              }}>
                {[
                  ["Case Code",  generated.case_code],
                  ["Name",       generated.name],
                  ["Age / Sex",  `${generated.age}y / ${generated.sex}`],
                  ["Occupation", generated.occupation],
                  ["Specialty",  generated.specialty],
                  ["Difficulty", generated.difficulty],
                  ["Emotional",  generated.emotional_tone],
                  ["Vitals",     `HR ${generated.vitals?.hr} | BP ${generated.vitals?.bp} | SpO₂ ${generated.vitals?.spo2}%`],
                ].map(([k, v]) => (
                  <div key={k} style={{
                    background: "var(--ground-4)", borderRadius: 6, padding: "8px 10px",
                  }}>
                    <div style={{
                      fontFamily: "var(--mono)", fontSize: 9,
                      color: "var(--bone-3)", marginBottom: 3,
                    }}>{k.toUpperCase()}</div>
                    <div style={{
                      fontFamily: "var(--sans)", fontSize: 11, color: "var(--bone)",
                    }}>{v}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Chief complaint */}
            <div className="card2" style={{
              padding: 14, marginBottom: 12,
              borderLeft: "3px solid var(--amber)",
            }}>
              <div style={{
                fontFamily: "var(--mono)", fontSize: 9,
                color: "var(--amber)", marginBottom: 6,
              }}>CHIEF COMPLAINT (patient's words)</div>
              <div style={{
                fontFamily: "var(--serif)", fontStyle: "italic",
                fontSize: 14, color: "var(--bone-2)", lineHeight: 1.7,
              }}>"{generated.chief_complaint}"</div>
            </div>

            {/* Case background */}
            <div className="card2" style={{ padding: 14, marginBottom: 12 }}>
              <div style={{
                fontFamily: "var(--mono)", fontSize: 9, color: "var(--bone-3)",
                letterSpacing: "0.1em", marginBottom: 8,
              }}>CASE BACKGROUND (AI roleplay context)</div>
              <div style={{
                fontFamily: "var(--sans)", fontSize: 11,
                color: "var(--bone-2)", lineHeight: 1.8,
                maxHeight: 180, overflowY: "auto",
              }}>{generated.case_background}</div>
            </div>

            {/* Diagnosis */}
            <div style={{
              display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12,
            }}>
              <div className="card2" style={{ padding: 14, borderLeft: "3px solid var(--vital)" }}>
                <div style={{
                  fontFamily: "var(--mono)", fontSize: 9, color: "var(--vital)", marginBottom: 6,
                }}>CORRECT DIAGNOSIS</div>
                <div style={{
                  fontFamily: "var(--sans)", fontSize: 12,
                  color: "var(--bone)", lineHeight: 1.6,
                }}>{generated.correct_diagnosis}</div>
              </div>
              <div className="card2" style={{ padding: 14 }}>
                <div style={{
                  fontFamily: "var(--mono)", fontSize: 9,
                  color: "var(--bone-3)", marginBottom: 6,
                }}>DIFFERENTIALS</div>
                {(generated.differential_diagnoses || []).map((d, i) => (
                  <div key={i} style={{
                    fontFamily: "var(--sans)", fontSize: 11,
                    color: "var(--bone-2)", marginBottom: 3,
                  }}>{i + 1}. {d}</div>
                ))}
              </div>
            </div>

            {/* Findings */}
            <div className="card2" style={{ padding: 14, marginBottom: 12 }}>
              <div style={{
                fontFamily: "var(--mono)", fontSize: 9, color: "var(--bone-3)",
                letterSpacing: "0.1em", marginBottom: 10,
              }}>EXAMINATION FINDINGS ({generated.findings?.length || 0} total)</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {(generated.findings || []).map((f, i) => (
                  <span key={i} className="tag" style={{
                    borderColor: f.is_positive ? "var(--blood)" : "var(--vital)",
                    color:       f.is_positive ? "var(--blood)" : "var(--vital)",
                  }}>
                    {f.finding_name}: {f.is_positive ? "+ve" : "−ve"}
                  </span>
                ))}
              </div>
            </div>

            {/* ECG preview */}
            <div className="card2" style={{ padding: 14, marginBottom: 12 }}>
              <div style={{
                display: "flex", justifyContent: "space-between",
                alignItems: "center", marginBottom: 4,
              }}>
                <div style={{
                  fontFamily: "var(--mono)", fontSize: 9, color: "var(--bone-3)",
                  letterSpacing: "0.1em",
                }}>ECG SIGNAL PREVIEW</div>
                {ecgLoading && (
                  <div style={{
                    display: "flex", alignItems: "center", gap: 6,
                    fontFamily: "var(--mono)", fontSize: 9, color: "var(--bone-3)",
                  }}>
                    <Spinner size={10}/>
                    Fetching from PhysioNet…
                  </div>
                )}
              </div>
              {ecgPreview ? (
                <ECGPreview
                  samples={ecgPreview.samples}
                  rhythmType={ecgPreview.rhythmType}
                  source={ecgPreview.source}
                  recordName={ecgPreview.recordName}
                />
              ) : !ecgLoading ? (
                <div style={{
                  fontFamily: "var(--mono)", fontSize: 10, color: "var(--bone-4)",
                  padding: "16px 0",
                }}>ECG will be fetched during save.</div>
              ) : null}
            </div>

            {/* Avatar overlay preview */}
            <div className="card2" style={{ padding: 14, marginBottom: 20 }}>
              <div style={{
                fontFamily: "var(--mono)", fontSize: 9, color: "var(--bone-3)",
                letterSpacing: "0.1em", marginBottom: 10,
              }}>AVATAR ENGINE — DISEASE OVERLAYS</div>
              {(() => {
                const overlays = getOverlaysForDiagnosis(generated.correct_diagnosis);
                const cls      = classifyPatient(
                  generated.age, generated.sex,
                  generated.vitals?.weight
                    ? generated.vitals.weight / ((generated.height_cm || 165) / 100) ** 2
                    : 22,
                  generated.correct_diagnosis
                );
                return (
                  <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
                    <div style={{
                      padding: "10px 14px", background: "var(--ground-4)",
                      borderRadius: 8, flex: 1,
                    }}>
                      <div style={{
                        fontFamily: "var(--mono)", fontSize: 8,
                        color: "var(--bone-4)", marginBottom: 8,
                      }}>AVATAR LOOKUP</div>
                      <div style={{
                        fontFamily: "var(--sans)", fontSize: 11, color: "var(--bone-2)",
                      }}>
                        Looking for: <code style={{ color: "var(--amber)", fontSize: 10 }}>
                          {cls.sex}_{cls.ageBucket}_{cls.skinTone}_{cls.bmiBucket}.png
                        </code>
                      </div>
                      <div style={{
                        fontFamily: "var(--sans)", fontSize: 10, color: "var(--bone-3)", marginTop: 4,
                      }}>
                        Bucket: <code style={{ fontSize: 10 }}>supabase/avatars/</code>
                      </div>
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{
                        fontFamily: "var(--mono)", fontSize: 8,
                        color: "var(--bone-4)", marginBottom: 8,
                      }}>OVERLAYS TO APPLY</div>
                      {overlays.length > 0 ? (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                          {overlays.map(ov => (
                            <span key={ov} className="tag" style={{
                              borderColor: "var(--vital)", color: "var(--vital)",
                            }}>
                              {DISEASE_OVERLAYS[ov]?.label || ov}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <div style={{
                          fontFamily: "var(--sans)", fontSize: 11, color: "var(--bone-4)",
                        }}>No disease overlays for this diagnosis</div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Save button */}
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button className="btn" onClick={() => setStep("select")}>← Regenerate</button>
              <button className="btn btn-primary" onClick={handleSave}
                disabled={generating}
                style={{ padding: "11px 28px", fontSize: 14, borderRadius: 9 }}>
                {generating
                  ? <><Spinner size={14} color="#fff"/> Saving…</>
                  : "✓ Save Patient →"}
              </button>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════
            STEP 3 — SAVING
        ════════════════════════════════════════════════════ */}
        {step === "saving" && (
          <div className="fade-up" style={{ textAlign: "center", padding: "60px 24px" }}>
            <div style={{
              fontFamily: "var(--condensed)", fontWeight: 900, fontSize: 22,
              color: "var(--bone)", marginBottom: 6,
              letterSpacing: "-0.03em", textTransform: "uppercase",
            }}>Building Patient</div>
            <div style={{
              fontFamily: "var(--sans)", fontSize: 13,
              color: "var(--bone-3)", marginBottom: 36, lineHeight: 1.7,
            }}>
              Saving record · fetching real ECG from PhysioNet · generating avatar overlay
            </div>
            <SaveProgress currentStage={saveStage} label={stageLabel} done={false}/>
          </div>
        )}

        {/* ════════════════════════════════════════════════════
            STEP 4 — DONE
        ════════════════════════════════════════════════════ */}
        {step === "done" && result && (
          <div className="fade-up" style={{ padding: "40px 0" }}>
            <div style={{ textAlign: "center", marginBottom: 40 }}>
              <div style={{ fontSize: 52, marginBottom: 14 }}>🎉</div>
              <div style={{
                fontFamily: "var(--condensed)", fontWeight: 900, fontSize: 28,
                color: "var(--vital)", marginBottom: 8,
                letterSpacing: "-0.03em", textTransform: "uppercase",
              }}>Patient Created</div>
              <div style={{
                fontFamily: "var(--mono)", fontSize: 12,
                color: "var(--bone-3)", marginBottom: 4,
              }}>{result.patient.case_code}</div>
              <div style={{
                fontFamily: "var(--sans)", fontSize: 16,
                color: "var(--bone-2)", marginBottom: 28,
              }}>
                {result.patient.name} · {result.patient.age}y · {result.patient.sex}
              </div>
            </div>

            {/* Result summary cards */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 32 }}>
              {/* ECG card */}
              <div style={{
                padding: "18px 20px", borderRadius: 12,
                background: "var(--ground-3)",
                border: "1px solid var(--bone-5)",
                borderTop: "3px solid var(--blood)",
              }}>
                <div style={{
                  fontFamily: "var(--mono)", fontSize: 9, color: "var(--blood)",
                  letterSpacing: "0.1em", marginBottom: 10,
                }}>❤️ ECG SIGNAL</div>
                <div style={{
                  display: "flex", alignItems: "center", gap: 8, marginBottom: 8,
                }}>
                  <span className="tag" style={{
                    borderColor: result.ecgSource === "mitbih" ? "var(--vital)" : "var(--amber)",
                    color:       result.ecgSource === "mitbih" ? "var(--vital)" : "var(--amber)",
                  }}>
                    {result.ecgSource === "mitbih" ? "MIT-BIH REAL" : "SYNTHETIC"}
                  </span>
                </div>
                {result.ecgSource === "mitbih" && (
                  <div style={{
                    fontFamily: "var(--sans)", fontSize: 11,
                    color: "var(--bone-2)", marginBottom: 4,
                  }}>
                    Record: <strong>{result.ecgRecord}</strong>
                  </div>
                )}
                <div style={{ fontFamily: "var(--sans)", fontSize: 11, color: "var(--bone-2)" }}>
                  Rhythm: <strong>{result.ecgRhythm?.replace(/_/g, " ")}</strong>
                </div>
                <div style={{
                  fontFamily: "var(--mono)", fontSize: 9, color: "var(--bone-4)", marginTop: 8,
                }}>
                  Source: {result.ecgSource === "mitbih"
                    ? "PhysioNet MIT-BIH Arrhythmia Database"
                    : "McSharry ODE ECG Synthesis (JS)"}
                </div>
              </div>

              {/* Avatar card */}
              <div style={{
                padding: "18px 20px", borderRadius: 12,
                background: "var(--ground-3)",
                border: "1px solid var(--bone-5)",
                borderTop: "3px solid var(--vital)",
              }}>
                <div style={{
                  fontFamily: "var(--mono)", fontSize: 9, color: "var(--vital)",
                  letterSpacing: "0.1em", marginBottom: 10,
                }}>🖼️ PATIENT AVATAR</div>
                {result.placeholder ? (
                  <div className="tag" style={{
                    borderColor: "var(--amber)", color: "var(--amber)", marginBottom: 8,
                  }}>PLACEHOLDER (no base image)</div>
                ) : (
                  <div className="tag" style={{
                    borderColor: "var(--vital)", color: "var(--vital)", marginBottom: 8,
                  }}>AVATAR + OVERLAYS ✓</div>
                )}
                {result.overlays?.length > 0 ? (
                  <div>
                    <div style={{
                      fontFamily: "var(--mono)", fontSize: 9,
                      color: "var(--bone-4)", marginBottom: 6,
                    }}>APPLIED OVERLAYS</div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                      {result.overlays.map(ov => (
                        <span key={ov} className="tag" style={{
                          fontSize: 9, borderColor: "var(--vital)", color: "var(--vital)",
                        }}>
                          {DISEASE_OVERLAYS[ov]?.label || ov}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div style={{
                    fontFamily: "var(--sans)", fontSize: 11, color: "var(--bone-3)",
                  }}>No disease overlays</div>
                )}
                {result.placeholder && (
                  <div style={{
                    fontFamily: "var(--mono)", fontSize: 9, color: "var(--amber)", marginTop: 10,
                    padding: "8px 10px", background: "rgba(245,158,11,0.08)",
                    borderRadius: 6, lineHeight: 1.5,
                  }}>
                    Upload base images to Supabase bucket "avatars" to enable real avatar rendering.
                    See naming convention in code header comments.
                  </div>
                )}
              </div>
            </div>

            {/* Action buttons */}
            <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
              <div style={{ textAlign: "center", marginBottom: 20 }}>
  <button className="btn btn-primary" style={{ padding: "12px 28px", borderRadius: 9 }}
    onClick={() => setShowStudio(true)}>
    🧍 Open Avatar Studio →
  </button>
</div>

{showStudio && (
  <AvatarStudio
    patient={result.patient}
    caseInfo={generated}
    supabase={supabase}
    callLLM={callOpenRouter}
    onClose={() => setShowStudio(false)}
  />
)}
              <button className="btn btn-primary"
                style={{ padding: "12px 28px", borderRadius: 9, fontSize: 14 }}
                onClick={handleReset}>
                + Create Another Patient
              </button>
              <button className="btn"
                style={{ padding: "12px 28px", borderRadius: 9, fontSize: 14 }}
                onClick={onDone}>
                ← Go to Dashboard
              </button>
            </div>
          </div>
        )}

      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
/*
  NOTE: CreatePatientForm, AssetUploadPanel, FindingsEditor, DiagnosisEditor
  are NO LONGER NEEDED as standalone exported components — they are fully
  replaced by the agentic flow inside AddPatientView above.
  
  You can DELETE the old CreatePatientForm, AssetUploadPanel, FindingsEditor,
  and DiagnosisEditor functions entirely from App.jsx.
  
  The ASSET_TYPES constant is still used in AssetUploadPanel if you keep it
  for manual override — you can also delete it if you want.
*/

/* ═══════════════════════════════════════════════════════════════════════
   ROOT APP
═══════════════════════════════════════════════════════════════════════ */
/**
 * ═══════════════════════════════════════════════════════════════════
 * DROP-IN PATCH — paste this at the very bottom of App.jsx,
 * replacing the existing  export default function App() { … }  block.
 *
 * Also add ONE import at the top of App.jsx (after the existing imports):
 *   import LandingPage from "./LandingPage.jsx";
 * ═══════════════════════════════════════════════════════════════════
 */

export default function App() {
  const [view, setView]       = useState("loading");
  const [user, setUser]       = useState(null);
  const [patient, setPatient] = useState(null);
  const [debrief, setDebrief] = useState(null);

  useEffect(() => {
    const route = getCurrentRoute();

    // Secret admin route — bypass landing entirely
    if (route === CONFIG.ADD_PATIENT_SECRET_ROUTE) {
      setView("addpatient");
      return;
    }

    // Check auth first — if already logged in, go straight to dashboard
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser(session.user);
        setView("dashboard");
      } else {
        // ← NEW: unauthenticated users see the landing page first
        setView("landing");
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      if (session?.user) {
        setUser(session.user);
        setView("dashboard");
      } else {
        setUser(null);
        // If they sign out, return them to the landing page
        setView("landing");
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      if (getCurrentRoute() === CONFIG.ADD_PATIENT_SECRET_ROUTE) setView("addpatient");
    };
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("popstate", onHashChange);
    return () => {
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("popstate", onHashChange);
    };
  }, []);

  return (
    <>
      {/* ── Spinner while Supabase session resolves ── */}
      {view === "loading" && (
        <div style={{
          height: "100vh", display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
          background: "var(--bg)", gap: 24,
        }}>
          <Logo size="lg" />
          <Spinner size={28} />
        </div>
      )}

      {/* ── Landing page — shown to every unauthenticated visitor ── */}
      {view === "landing" && (
        <LandingPage
          onEnter={() => setView("auth")}
        />
      )}

      {/* ── Auth ── */}
      {view === "auth" && (
        <AuthView onAuth={u => { setUser(u); setView("dashboard"); }} />
      )}

      {/* ── Dashboard ── */}
      {view === "dashboard" && user && (
        <Dashboard
          user={user}
          onSelectPatient={p => { setPatient(p); setView("simulation"); }}
          onSignOut={async () => {
            await supabase.auth.signOut();
            setUser(null);
            setView("landing"); // ← return to landing on sign-out
          }}
        />
      )}

      {/* ── Simulation ── */}
      {view === "simulation" && user && patient && (
        <SimulationView
          user={user}
          patient={patient}
          onExit={() => setView("dashboard")}
          onDebrief={d => { setDebrief(d); setView("debrief"); }}
        />
      )}

      {/* ── Debrief ── */}
      {view === "debrief" && debrief && (
        <DebriefView
          data={debrief}
          onExit={() => { setPatient(null); setDebrief(null); setView("dashboard"); }}
        />
      )}

      {/* ── Admin: Add Patient ── */}
      {view === "addpatient" && (
        <AddPatientView
          onDone={() => {
            window.location.hash = "";
            if (user) setView("dashboard");
            else setView("landing"); // ← return to landing, not auth
          }}
        />
      )}
    </>
  );
} 

 