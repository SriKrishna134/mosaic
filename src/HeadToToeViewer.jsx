/**
 * HeadToToeViewer.jsx
 * ───────────────────────────────────────────────────────────────────
 * Student-facing "pseudo-3D" head-to-toe viewer.
 *
 *  • Rotates through the uploaded avatar photos (front → ¾ → side → back → side)
 *  • Short crossfade between views so it feels like turning the patient
 *  • Cursor is a zoom-in pointer; clicking the body opens a circular
 *    magnifier bubble (NOT a full-image zoom) at that spot
 *  • Slide-out "Findings notebook" on the right; notes are lifted to the
 *    parent (SimulationView) so they survive stage changes and feed the
 *    evaluation + case-sheet.
 *
 * Also exports the shared angle table + URL resolver used by AvatarStudio.
 */
import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

/* ── Shared angle table ────────────────────────────────────────────────
   degrees = position on the rotation ring (camera orbits the subject).
   To add more angles later (e.g. back ¾) just add a row here — the
   studio, the prompts and the viewer all read from this array.        */
export const AVATAR_ANGLES = [
  {
    id: "front", label: "Front", degrees: 0, required: true,
    camera:
      "Camera placed directly in front of the subject at exactly 0° (true front view). The subject faces the camera; face, chest and abdomen fully visible.",
  },
  {
    id: "front_right", label: "Front ¾ right", degrees: 45, required: false,
    camera:
      "The subject does not move; the camera orbits 45° toward the subject's RIGHT (front three-quarter view). The subject's right shoulder is nearer the camera and the face is turned about 45° from the lens.",
  },
  {
    id: "right", label: "Right side", degrees: 90, required: true,
    camera:
      "The subject does not move; the camera orbits to exactly 90° at the subject's RIGHT side (true right lateral profile). The subject's right arm and right flank are nearest the camera, and the subject faces the right edge of the frame.",
  },
  {
    id: "back", label: "Back", degrees: 180, required: true,
    camera:
      "The subject does not move; the camera orbits to exactly 180°, directly behind the subject (true back view). Back of the head, shoulders, spine and buttocks fully visible.",
  },
  {
    id: "left", label: "Left side", degrees: 270, required: true,
    camera:
      "The subject does not move; the camera orbits to exactly 90° at the subject's LEFT side (true left lateral profile). The subject's left arm and left flank are nearest the camera, and the subject faces the left edge of the frame.",
  },
];

/* Resolve a stored path to a public URL (handles both storage layouts
   that already exist in your code base) */
export function resolveAssetUrl(supabase, path) {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  if (path.startsWith("/patients/")) {
    const { data } = supabase.storage.from("public").getPublicUrl(path.replace(/^\//, ""));
    return data?.publicUrl || path;
  }
  const { data } = supabase.storage.from("patient-assets").getPublicUrl(path);
  return data?.publicUrl || null;
}

const QUICK_TAGS = [
  "Pallor", "Icterus", "Cyanosis", "Clubbing", "Pedal edema",
  "Abdominal distension", "Cachexia", "Spider naevi", "Scratch marks",
];

const LENS_R = 96; // lens radius in px

export default function HeadToToeViewer({ assets, supabase, notes, setNotes }) {
  /* ── Build the ordered ring of views from uploaded assets ── */
  const views = useMemo(() => {
    return (assets || [])
      .filter(a => a.asset_type === "avatar_view")
      .map(a => {
        const def = AVATAR_ANGLES.find(x => x.id === a.metadata?.angle);
        return def ? { ...def, url: resolveAssetUrl(supabase, a.storage_path) } : null;
      })
      .filter(v => v && v.url)
      .sort((a, b) => a.degrees - b.degrees);
  }, [assets, supabase]);

  const [idx, setIdx]           = useState(0);
  const [lens, setLens]         = useState(null);   // { x, y, w, h }
  const [zoom, setZoom]         = useState(2.6);
  const [draft, setDraft]       = useState("");
  const [sideOpen, setSideOpen] = useState(true);
  const stageRef = useRef(null);
  const inputRef = useRef(null);

  const view = views[idx];

  /* Preload every view so the crossfade never flashes */
  useEffect(() => {
    views.forEach(v => { const i = new Image(); i.src = v.url; });
  }, [views]);

  const go = useCallback((dir) => {
    if (!views.length) return;
    setLens(null);
    setIdx(i => (i + dir + views.length) % views.length);
  }, [views.length]);

  /* Keyboard: ← → rotate, Esc closes the lens */
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft")  go(-1);
      if (e.key === "Escape")     setLens(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  /* Click on the body → open / move the magnifier bubble */
  const handleStageClick = (e) => {
    const r = stageRef.current?.getBoundingClientRect();
    if (!r) return;
    setLens({ x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height });
  };

  const addNote = (text) => {
    const t = (text ?? draft).trim();
    if (!t || !view) return;
    setNotes(p => [...p, {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      view: view.id, viewLabel: view.label, text: t, ts: Date.now(),
    }]);
    setDraft("");
  };

  const noteThisSpot = () => {
    setSideOpen(true);
    setDraft(`${view.label}: `);
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  /* ── Empty state ── */
  if (!views.length) {
    return (
      <div style={{
        padding: "70px 30px", textAlign: "center",
        border: "1px dashed var(--bone-5)", borderRadius: 14, color: "var(--bone-3)",
      }}>
        <div style={{ fontSize: 34, marginBottom: 10 }}>🧍</div>
        <div style={{ fontFamily: "var(--sans)", fontSize: 14, color: "var(--bone-2)", marginBottom: 4 }}>
          No patient views uploaded yet
        </div>
        <div style={{ fontFamily: "var(--sans)", fontSize: 12 }}>
          An administrator needs to add the avatar images for this case in Avatar Studio.
        </div>
      </div>
    );
  }

  const arrowBtn = (dir, glyph) => (
    <button
      onClick={() => go(dir)}
      aria-label={dir > 0 ? "Rotate right" : "Rotate left"}
      style={{
        width: 44, height: 44, borderRadius: "50%", flexShrink: 0,
        border: "1px solid var(--bone-5)", background: "var(--ground-3)",
        color: "var(--bone)", fontSize: 18, cursor: "pointer",
        display: "flex", alignItems: "center", justifyContent: "center",
        transition: "background .15s, transform .15s",
      }}
      onMouseEnter={e => { e.currentTarget.style.background = "var(--ground-4)"; e.currentTarget.style.transform = "scale(1.06)"; }}
      onMouseLeave={e => { e.currentTarget.style.background = "var(--ground-3)"; e.currentTarget.style.transform = "none"; }}
    >
      {glyph}
    </button>
  );

  const lensBtn = {
    border: "none", background: "transparent", color: "#fff",
    fontFamily: "var(--mono)", fontSize: 11, cursor: "pointer", padding: "4px 8px",
  };

  return (
    <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>

      {/* ═══ LEFT — rotating patient ═══ */}
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {arrowBtn(-1, "‹")}

          {/* Stage — fixed 2:3 so every view lines up exactly */}
          <div
            ref={stageRef}
            onClick={handleStageClick}
            style={{
              position: "relative",
              height: "clamp(420px, 68vh, 680px)", aspectRatio: "2 / 3",
              background: "#fff", borderRadius: 14,
              cursor: "zoom-in", userSelect: "none",
              boxShadow: "0 6px 30px rgba(0,0,0,0.45)",
            }}
          >
            <div style={{ position: "absolute", inset: 0, borderRadius: 14, overflow: "hidden" }}>
              <AnimatePresence initial={false}>
                <motion.img
                  key={view.id}
                  src={view.url}
                  alt={view.label}
                  draggable={false}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
                />
              </AnimatePresence>
            </div>

            {/* Magnifier bubble */}
            <AnimatePresence>
              {lens && (
                <>
                  <motion.div
                    key="lens"
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.6 }}
                    transition={{ duration: 0.14 }}
                    onClick={(e) => { e.stopPropagation(); setLens(null); }}
                    style={{
                      position: "absolute",
                      left: lens.x - LENS_R, top: lens.y - LENS_R,
                      width: LENS_R * 2, height: LENS_R * 2, borderRadius: "50%",
                      border: "3px solid rgba(255,255,255,0.95)",
                      boxShadow: "0 0 0 1px rgba(0,0,0,0.35), 0 10px 30px rgba(0,0,0,0.45)",
                      backgroundColor: "#fff",
                      backgroundImage: `url(${view.url})`,
                      backgroundRepeat: "no-repeat",
                      backgroundOrigin: "border-box",
                      backgroundSize: `${lens.w * zoom}px ${lens.h * zoom}px`,
                      backgroundPosition: `${LENS_R - lens.x * zoom}px ${LENS_R - lens.y * zoom}px`,
                      cursor: "zoom-out", zIndex: 5,
                    }}
                  />
                  <motion.div
                    key="lens-controls"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      position: "absolute", zIndex: 6,
                      left: lens.x, top: lens.y + LENS_R + 10, transform: "translateX(-50%)",
                      display: "flex", alignItems: "center", gap: 2,
                      background: "rgba(13,12,11,0.92)", borderRadius: 20, padding: "2px 6px",
                      border: "1px solid var(--bone-5)", whiteSpace: "nowrap",
                    }}
                  >
                    <button style={lensBtn} onClick={() => setZoom(z => Math.max(1.6, +(z - 0.4).toFixed(1)))}>−</button>
                    <span style={{ ...lensBtn, cursor: "default", color: "var(--bone-3)" }}>{zoom.toFixed(1)}×</span>
                    <button style={lensBtn} onClick={() => setZoom(z => Math.min(5, +(z + 0.4).toFixed(1)))}>+</button>
                    <span style={{ width: 1, height: 14, background: "var(--bone-5)", margin: "0 4px" }} />
                    <button style={{ ...lensBtn, color: "var(--vital)" }} onClick={noteThisSpot}>+ Note</button>
                    <button style={lensBtn} onClick={() => setLens(null)}>✕</button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          {arrowBtn(1, "›")}
        </div>

        {/* View indicator */}
        <div style={{ marginTop: 16, display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ display: "flex", gap: 6 }}>
            {views.map((v, i) => (
              <button
                key={v.id} title={v.label}
                onClick={() => { setLens(null); setIdx(i); }}
                style={{
                  width: i === idx ? 22 : 7, height: 7, borderRadius: 4, border: "none", cursor: "pointer",
                  background: i === idx ? "var(--blood)" : "var(--bone-5)",
                  transition: "all .2s",
                }}
              />
            ))}
          </div>
          <span style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--bone-3)", letterSpacing: "0.08em" }}>
            {view.label} · {view.degrees}°
          </span>
        </div>
        <div style={{ marginTop: 6, fontFamily: "var(--sans)", fontSize: 11, color: "var(--bone-4)" }}>
          Click the body to magnify · ← → to rotate
        </div>
      </div>

      {/* ═══ RIGHT — findings notebook ═══ */}
      <div style={{
        width: sideOpen ? 300 : 44, flexShrink: 0, transition: "width .22s ease",
        position: "sticky", top: 12,
        background: "var(--ground-3)", border: "1px solid var(--bone-5)", borderRadius: 14,
        overflow: "hidden", display: "flex", flexDirection: "column",
        maxHeight: "clamp(420px, 78vh, 740px)",
      }}>
        <button
          onClick={() => setSideOpen(o => !o)}
          style={{
            display: "flex", alignItems: "center", justifyContent: sideOpen ? "space-between" : "center",
            padding: "12px 14px", background: "transparent", border: "none",
            borderBottom: sideOpen ? "1px solid var(--bone-5)" : "none",
            color: "var(--bone)", cursor: "pointer",
          }}
        >
          {sideOpen ? (
            <>
              <span style={{ fontFamily: "var(--sans)", fontSize: 13, fontWeight: 600 }}>
                Findings notebook
                <span style={{ marginLeft: 8, fontFamily: "var(--mono)", fontSize: 10, color: "var(--bone-3)" }}>
                  {notes.length}
                </span>
              </span>
              <span style={{ color: "var(--bone-3)" }}>›</span>
            </>
          ) : (
            <span style={{ color: "var(--bone-3)" }}>‹</span>
          )}
        </button>

        {sideOpen && (
          <>
            <div style={{ padding: "12px 14px 4px", display: "flex", flexWrap: "wrap", gap: 5 }}>
              {QUICK_TAGS.map(t => (
                <button
                  key={t}
                  onClick={() => { setDraft(`${view.label}: ${t} – `); inputRef.current?.focus(); }}
                  style={{
                    padding: "3px 9px", borderRadius: 12, border: "1px solid var(--bone-5)",
                    background: "transparent", color: "var(--bone-2)",
                    fontFamily: "var(--sans)", fontSize: 10.5, cursor: "pointer",
                  }}
                >
                  {t}
                </button>
              ))}
            </div>

            <div style={{ padding: "8px 14px 12px", display: "flex", gap: 6 }}>
              <input
                ref={inputRef}
                className="inp"
                style={{ flex: 1, fontSize: 12 }}
                placeholder={`Note on ${view.label.toLowerCase()} view…`}
                value={draft}
                onChange={e => setDraft(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") addNote(); }}
              />
              <button className="btn btn-primary btn-sm" onClick={() => addNote()} disabled={!draft.trim()}>
                Add
              </button>
            </div>

            <div className="popup-scroll" style={{ flex: 1, overflowY: "auto", padding: "0 14px 14px" }}>
              {notes.length === 0 ? (
                <div style={{ fontFamily: "var(--sans)", fontSize: 12, color: "var(--bone-4)", fontStyle: "italic", padding: "14px 0" }}>
                  Rotate the patient, magnify anything suspicious, and record what you see. These notes feed your
                  evaluation and the case sheet.
                </div>
              ) : (
                notes.map(n => (
                  <div key={n.id} style={{ padding: "9px 0", borderTop: "1px solid var(--bone-5)", display: "flex", gap: 8 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontFamily: "var(--mono)", fontSize: 9, color: "var(--blood)", marginBottom: 3 }}>
                        {n.viewLabel}
                      </div>
                      <div style={{ fontFamily: "var(--sans)", fontSize: 12.5, color: "var(--bone-2)", lineHeight: 1.55 }}>
                        {n.text}
                      </div>
                    </div>
                    <button
                      onClick={() => setNotes(p => p.filter(x => x.id !== n.id))}
                      aria-label="Delete note"
                      style={{ background: "none", border: "none", color: "var(--bone-4)", cursor: "pointer", alignSelf: "flex-start" }}
                    >
                      ×
                    </button>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}