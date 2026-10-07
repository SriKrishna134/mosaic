/**
 * MediSim Dashboard.jsx  v2  "THE INDEX"
 * Self-contained: no dependency on Logo / Spinner / StatStrip / SwipeDeck.
 * Props unchanged: { user, onSelectPatient, onSignOut }
 * Adjust the supabase import path below to match your project.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
/* ───────────── tokens (same as landing page) ───────────── */
const C = { cream: "#F0EBE1", paper: "#F8F5EE", ink: "#1C1A14", deep: "#1F3524", sage: "#3D5A3E" };
const SERIF = "'Playfair Display', serif";
const SANS = "'Space Grotesk', sans-serif";
const EASE = "cubic-bezier(.19,1,.22,1)";
const LEVEL = { easy: 1, moderate: 2, hard: 3 };
const CONFIG = {
  OPENROUTER_API_KEY: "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",
  SUPABASE_URL:      "https://vbbuoklaaocxglxrfrae.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZiYnVva2xhYW9jeGdseHJmcmFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg1ODI1NjksImV4cCI6MjA5NDE1ODU2OX0.PdoqodXz4nTJyj7-2_RaZ4jNXxQ3q38hnOG6LSXnpyg",
  ADD_PATIENT_SECRET_ROUTE: "addpatient",
  ADD_PATIENT_PASSWORD: "medisim2025",
  GEMINI_API_KEY: "AIzaSyAaZGuDEqyKgjVmzUWrLxMyb-AUvA8hnvc"
};

const supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;1,400&family=Space+Grotesk:wght@300;400;500&display=swap');
.md-root *,.md-root *::before,.md-root *::after{box-sizing:border-box}
.md-root button{font-family:inherit}
.md-grid{display:grid;grid-template-columns:1.5fr 1fr;gap:6vw;align-items:start}
.md-side{position:sticky;top:96px}
.md-row:focus-visible,.md-link:focus-visible,.md-open:focus-visible{outline:2px solid ${C.sage};outline-offset:3px}
.md-inp::placeholder{color:rgba(28,26,20,.35)}
@keyframes md-spin{to{transform:rotate(360deg)}}
@media (max-width:900px){.md-grid{grid-template-columns:1fr}.md-side{display:none}.md-cols{grid-template-columns:5rem 1fr 3rem!important}.md-spec{display:none}}
@media (prefers-reduced-motion:reduce){.md-root *{transition:none!important}}
`;

/* ───────────── masked line reveal ───────────── */
function Lines({ lines, style, delay = 0 }) {
  const ref = useRef(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setVis(true), { threshold: 0.2 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} style={style}>
      {lines.map((l, i) => (
        <div key={i} style={{ overflow: "hidden", paddingBottom: ".14em", marginBottom: "-.14em" }}>
          <div style={{ transform: vis ? "none" : "translateY(108%)", transition: `transform 1.4s ${EASE} ${delay + i * 0.12}s` }}>{l}</div>
        </div>
      ))}
    </div>
  );
}

/* ───────────── small pieces ───────────── */
const Dots = ({ level }) => (
  <span aria-label={`Difficulty ${level} of 3`} style={{ display: "inline-flex", gap: 4 }}>
    {[1, 2, 3].map((i) => (
      <i key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: i <= level ? C.sage : "rgba(28,26,20,.14)", display: "block" }} />
    ))}
  </span>
);

const Spinner = () => (
  <div style={{ width: 26, height: 26, border: "1.5px solid rgba(28,26,20,.12)", borderTopColor: C.sage, borderRadius: "50%", animation: "md-spin 1s linear infinite" }} />
);

const vitalsOf = (v) =>
  v && typeof v === "object"
    ? Object.entries(v).filter(([, x]) => x !== null && typeof x !== "object").slice(0, 4)
    : [];

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
};

const quietBtn = (on) => ({
  background: "none", border: "none", padding: "4px 0", fontFamily: SANS, fontSize: 13, fontWeight: on ? 500 : 300,
  color: on ? C.deep : "rgba(28,26,20,.45)", borderBottom: `1px solid ${on ? C.sage : "transparent"}`,
  cursor: "pointer", textTransform: "capitalize", transition: `color .5s ${EASE}, border-color .5s ${EASE}`,
});

/* ───────────── preview panel (follows the hovered row) ───────────── */
function Preview({ p, onOpen }) {
  if (!p) return null;
  const vit = vitalsOf(p.vitals_json);
  return (
    <aside className="md-side" aria-live="polite">
      <div key={p.id} style={{ animation: `md-fade .9s ${EASE}` }}>
        <div style={{ aspectRatio: "4/5", overflow: "hidden", background: C.paper, display: "grid", placeItems: "center", position: "relative" }}>
          {p.patient_image_url ? (
            <img src={p.patient_image_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", filter: "saturate(.7) brightness(.97)" }} />
          ) : (
            <span style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: "5rem", color: "rgba(61,90,62,.28)" }}>
              {p.name?.[0] || "?"}
            </span>
          )}
        </div>
        <div style={{ marginTop: 22, fontFamily: SERIF, fontSize: "1.5rem", lineHeight: 1.2, letterSpacing: "-0.02em", color: C.deep }}>{p.name}</div>
        <div style={{ marginTop: 4, fontFamily: SANS, fontWeight: 300, fontSize: 13, color: "rgba(28,26,20,.6)" }}>
          {[p.age && `${p.age} years`, p.sex, p.occupation].filter(Boolean).join(", ")}
        </div>
        {vit.length > 0 && (
          <dl style={{ marginTop: 20, display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px 20px" }}>
            {vit.map(([k, v]) => (
              <div key={k}>
                <dt style={{ fontFamily: SANS, fontWeight: 300, fontSize: 11, color: "rgba(28,26,20,.45)", textTransform: "capitalize" }}>{k.replace(/_/g, " ")}</dt>
                <dd style={{ fontFamily: SERIF, fontSize: "1.15rem", color: C.ink }}>{String(v)}</dd>
              </div>
            ))}
          </dl>
        )}
        <button className="md-open" onClick={() => onOpen(p)} style={{ marginTop: 28, fontFamily: SANS, fontWeight: 500, fontSize: 13, color: C.cream, background: C.deep, border: "none", padding: "14px 36px", cursor: "pointer", transition: `background .6s ${EASE}` }}
          onMouseEnter={(e) => (e.currentTarget.style.background = C.sage)} onMouseLeave={(e) => (e.currentTarget.style.background = C.deep)}>
          Open case
        </button>
      </div>
    </aside>
  );
}

/* ───────────── dashboard ───────────── */
export default function Dashboard({ user, onSelectPatient, onSignOut }) {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [diff, setDiff] = useState("all");
  const [spec, setSpec] = useState("all");
  const [search, setSearch] = useState("");
  const [activeId, setActiveId] = useState(null);

  const load = async () => {
    setLoading(true); setError("");
    const { data, error: err } = await supabase
      .from("patients")
      .select("id,case_code,name,age,sex,occupation,chief_complaint,specialty,difficulty,vitals_json,patient_image_url")
      .eq("is_active", true)
      .order("created_at", { ascending: false });
    if (err) setError("We couldn't load the cases. Check your connection and try again.");
    setPatients(data || []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const specialties = useMemo(() => [...new Set(patients.map((p) => p.specialty).filter(Boolean))].sort(), [patients]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients.filter((p) => {
      const hit = !q || [p.name, p.chief_complaint, p.specialty].some((s) => s?.toLowerCase().includes(q));
      return hit && (diff === "all" || p.difficulty === diff) && (spec === "all" || p.specialty === spec);
    });
  }, [patients, search, diff, spec]);

  const active = filtered.find((p) => p.id === activeId) || filtered[0];
  const first = (user?.user_metadata?.full_name || user?.email || "").split(/[ @]/)[0];
  const clear = () => { setSearch(""); setDiff("all"); setSpec("all"); };

  return (
    <div className="md-root" style={{ minHeight: "100vh", background: C.cream, color: C.ink }}>
      <style>{CSS + "@keyframes md-fade{from{opacity:0}to{opacity:1}}"}</style>

      <header style={{ position: "sticky", top: 0, zIndex: 40, height: 60, padding: "0 4vw", display: "flex", alignItems: "center", justifyContent: "space-between",
        background: "rgba(240,235,225,.88)", backdropFilter: "blur(14px)" }}>
        <span style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 19, color: C.deep }}>MediSim</span>
        <div style={{ display: "flex", alignItems: "center", gap: 22, fontFamily: SANS, fontSize: 12, fontWeight: 300 }}>
          <span style={{ color: "rgba(28,26,20,.5)" }}>{user?.user_metadata?.full_name || user?.email}</span>
          <button className="md-link" onClick={onSignOut} style={{ background: "none", border: "none", padding: 0, fontSize: 12, fontWeight: 400, color: C.deep, cursor: "pointer" }}>Sign out</button>
        </div>
      </header>

      <main style={{ maxWidth: 1180, margin: "0 auto", padding: "9vh 4vw 12vh" }}>
        <Lines lines={[`${greeting()}${first ? `, ${first}` : ""}.`]} style={{ fontFamily: SERIF, fontWeight: 400, fontSize: "clamp(2.6rem,6vw,5.6rem)", lineHeight: 1.02, letterSpacing: "-0.035em", color: C.deep }} />
        <Lines delay={0.3} lines={["Choose a patient when you are ready."]} style={{ fontFamily: SANS, fontWeight: 300, fontSize: ".95rem", color: "rgba(28,26,20,.6)", marginTop: 22 }} />

        {/* filters: quiet text, not buttons */}
        <div style={{ marginTop: 64, display: "flex", flexWrap: "wrap", gap: "18px 44px", alignItems: "flex-end" }}>
          <input className="md-inp" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search cases" aria-label="Search cases"
            style={{ width: 220, background: "none", border: "none", borderBottom: "1px solid rgba(28,26,20,.2)", padding: "6px 0", fontFamily: SANS, fontWeight: 300, fontSize: 14, color: C.ink, outline: "none" }} />
          <div role="group" aria-label="Difficulty" style={{ display: "flex", gap: 20 }}>
            {["all", "easy", "moderate", "hard"].map((f) => (
              <button key={f} onClick={() => setDiff(f)} style={quietBtn(diff === f)}>{f === "all" ? "Any difficulty" : f}</button>
            ))}
          </div>
          {specialties.length > 1 && (
            <div role="group" aria-label="Specialty" style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
              {["all", ...specialties].map((s) => (
                <button key={s} onClick={() => setSpec(s)} style={quietBtn(spec === s)}>{s === "all" ? "All specialties" : s}</button>
              ))}
            </div>
          )}
        </div>

        <div className="md-grid" style={{ marginTop: 40 }}>
          <div>
            {loading ? (
              <div style={{ padding: "12vh 0", display: "flex", justifyContent: "center" }}><Spinner /></div>
            ) : error ? (
              <div style={{ padding: "8vh 0", fontFamily: SANS, fontWeight: 300, color: "rgba(28,26,20,.65)" }}>
                {error}{" "}
                <button className="md-link" onClick={load} style={{ background: "none", border: "none", color: C.deep, fontWeight: 500, cursor: "pointer", fontSize: "inherit" }}>Try again</button>
              </div>
            ) : filtered.length === 0 ? (
              <div style={{ padding: "8vh 0", fontFamily: SANS, fontWeight: 300, color: "rgba(28,26,20,.65)" }}>
                No cases match these filters.{" "}
                <button className="md-link" onClick={clear} style={{ background: "none", border: "none", color: C.deep, fontWeight: 500, cursor: "pointer", fontSize: "inherit" }}>Clear filters</button>
              </div>
            ) : (
              <>
                <div style={{ fontFamily: SANS, fontWeight: 300, fontSize: 12, color: "rgba(28,26,20,.45)", paddingBottom: 14, borderBottom: "1px solid rgba(28,26,20,.12)" }}>
                  {filtered.length} {filtered.length === 1 ? "case" : "cases"}
                </div>
                <ul style={{ listStyle: "none" }}>
                  {filtered.map((p) => {
                    const on = p.id === active?.id;
                    return (
                      <li key={p.id} style={{ borderBottom: "1px solid rgba(28,26,20,.12)" }}>
                        <button className="md-row md-cols" onClick={() => onSelectPatient(p)} onMouseEnter={() => setActiveId(p.id)} onFocus={() => setActiveId(p.id)}
                          style={{ width: "100%", textAlign: "left", background: "none", border: "none", cursor: "pointer", display: "grid", gridTemplateColumns: "6rem 1fr 9rem 3rem", alignItems: "center", gap: 16,
                            padding: "26px 0", opacity: on ? 1 : 0.42, transition: `opacity .8s ${EASE}` }}>
                          <span style={{ fontFamily: SANS, fontWeight: 300, fontSize: 11, color: "rgba(28,26,20,.55)" }}>{p.case_code}</span>
                          <span>
                            <span style={{ display: "block", fontFamily: SERIF, fontSize: "clamp(1.3rem,2.2vw,1.9rem)", lineHeight: 1.15, letterSpacing: "-0.025em", color: on ? C.deep : C.ink, transition: `color .8s ${EASE}, transform .8s ${EASE}`, transform: on ? "translateX(10px)" : "none" }}>
                              {p.chief_complaint}
                            </span>
                            <span style={{ display: "block", marginTop: 6, fontFamily: SANS, fontWeight: 300, fontSize: 12, color: "rgba(28,26,20,.55)" }}>
                              {[p.name, p.age && `${p.age}`, p.sex].filter(Boolean).join(", ")}
                            </span>
                          </span>
                          <span className="md-spec" style={{ fontFamily: SANS, fontWeight: 300, fontSize: 12, color: "rgba(28,26,20,.65)" }}>{p.specialty}</span>
                          <Dots level={LEVEL[p.difficulty] || 1} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>
          {!loading && !error && <Preview p={active} onOpen={onSelectPatient} />}
        </div>

        <p style={{ marginTop: 80, fontFamily: SANS, fontWeight: 300, fontSize: 11, color: "rgba(28,26,20,.35)" }}>
          All cases are for education only.
        </p>
      </main>
    </div>
  );
}