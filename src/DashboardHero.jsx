/**
 * MediSim — DashboardHero.jsx
 * Direction: Editorial case files. Architectural hero. Rick Owens restraint.
 * 
 * DROP-IN replacement for the hero section at the top of Dashboard.
 * Import this and replace the existing hero JSX block.
 */

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";

const EASE_EXPO = [0.16, 1, 0.3, 1];

/* ── Stagger container ────────────────────────────────────── */
const staggerContainer = {
  hidden:  {},
  visible: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } },
};
const fadeUp = {
  hidden:  { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
};

/* ─────────────────────────────────────────────────────────────────
   HERO COMPONENT
   Props: user, patients (array), onSignOut
──────────────────────────────────────────────────────────────── */
export function DashboardHero({ user, patients = [], onSignOut }) {
  const marqueeRef = useRef(null);
  const lineRef    = useRef(null);
  const containerRef = useRef(null);

  const totalCases    = patients.length;
  const completedCases = Math.floor(totalCases * 0.6); // placeholder
  const displayName   = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Doctor";
  const initials      = displayName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);

  /* ── Marquee GSAP ───────────────────────────────────────── */
  useGSAP(() => {
    if (!marqueeRef.current) return;
    const el = marqueeRef.current;
    const w  = el.scrollWidth / 2;
    gsap.fromTo(el, { x: 0 }, { x: -w, duration: 28, ease: "none", repeat: -1 });
  }, { scope: containerRef });

  /* ── Blood-line reveal ────────────────────────────────────  */
  useGSAP(() => {
    if (!lineRef.current) return;
    gsap.fromTo(lineRef.current, { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: "power3.inOut", delay: 0.3 });
  }, { scope: containerRef });

  const marqueeItems = [
    "CLINICAL SIMULATION", "·", "HISTORY TAKING", "·",
    "PHYSICAL EXAMINATION", "·", "INVESTIGATION", "·",
    "DIAGNOSIS", "·", "MEDISIM", "·",
    "CLINICAL SIMULATION", "·", "HISTORY TAKING", "·",
    "PHYSICAL EXAMINATION", "·", "INVESTIGATION", "·",
    "DIAGNOSIS", "·", "MEDISIM", "·",
  ];

  return (
    <div ref={containerRef}>
      {/* ── TOP NAV BAR ─────────────────────────────────────── */}
      <header style={{
        position:      "sticky",
        top:           0,
        zIndex:        40,
        background:    "rgba(13,12,11,0.94)",
        backdropFilter: "blur(24px) saturate(1.4)",
        borderBottom:  "1px solid var(--bone-5)",
        height:        52,
        display:       "flex",
        alignItems:    "center",
        padding:       "0 clamp(20px,3vw,40px)",
        justifyContent: "space-between",
      }}>
        {/* Logo text */}
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ display: "flex", flexDirection: "column", lineHeight: 1 }}>
            <span style={{
              fontFamily:    "var(--condensed)",
              fontWeight:    900,
              fontSize:      18,
              letterSpacing: "-0.04em",
              textTransform: "uppercase",
              color:         "var(--bone)",
            }}>
              MEDI<span style={{ color: "var(--blood)" }}>SIM</span>
            </span>
            <span style={{
              fontFamily:    "var(--mono)",
              fontSize:      7,
              letterSpacing: "0.18em",
              color:         "var(--bone-4)",
              textTransform: "uppercase",
              marginTop:     1,
            }}>
              Clinical Simulation
            </span>
          </div>
        </div>

        {/* Right cluster */}
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {/* Status dot */}
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{
              width:      5,
              height:     5,
              borderRadius: "50%",
              background: "var(--vital)",
              boxShadow:  "0 0 6px rgba(26,122,58,0.6)",
              animation:  "pulse 2.5s ease-in-out infinite",
            }}/>
            <span style={{
              fontFamily:    "var(--mono)",
              fontSize:      9,
              color:         "var(--bone-4)",
              letterSpacing: "0.12em",
              textTransform: "uppercase",
            }}>
              System Online
            </span>
          </div>

          {/* Initials badge */}
          <div style={{
            width:      28,
            height:     28,
            border:     "1px solid var(--bone-5)",
            display:    "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "var(--mono)",
            fontSize:   10,
            color:      "var(--bone-3)",
            letterSpacing: "0.06em",
            flexShrink: 0,
          }}>
            {initials}
          </div>

          <button
            onClick={onSignOut}
            style={{
              all:           "unset",
              cursor:        "pointer",
              fontFamily:    "var(--mono)",
              fontSize:      9,
              color:         "var(--bone-5)",
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              padding:       "6px 0",
              borderBottom:  "1px solid transparent",
              transition:    "color 0.2s, border-color 0.2s",
            }}
            onMouseEnter={e => {
              e.currentTarget.style.color = "var(--blood)";
              e.currentTarget.style.borderBottomColor = "var(--blood)";
            }}
            onMouseLeave={e => {
              e.currentTarget.style.color = "var(--bone-5)";
              e.currentTarget.style.borderBottomColor = "transparent";
            }}
          >
            Sign Out
          </button>
        </div>
      </header>

      {/* ── HERO BLOCK ──────────────────────────────────────── */}
      <div style={{
        padding:        "clamp(48px,8vh,96px) clamp(24px,4vw,64px) 0",
        position:       "relative",
        overflow:       "hidden",
        borderBottom:   "1px solid var(--bone-5)",
        paddingBottom:  "clamp(32px,5vh,56px)",
      }}>
        {/* Ambient blood glow */}
        <div style={{
          position:      "absolute",
          top:           "-20%",
          right:         "-5%",
          width:         "40vw",
          height:        "40vw",
          borderRadius:  "50%",
          background:    "radial-gradient(circle, rgba(204,34,0,0.04) 0%, transparent 68%)",
          pointerEvents: "none",
        }}/>

        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
        >
          {/* Eyebrow */}
          <motion.div variants={fadeUp} style={{ marginBottom: 20 }}>
            <span style={{
              fontFamily:    "var(--mono)",
              fontSize:      9,
              color:         "var(--bone-4)",
              letterSpacing: "0.22em",
              textTransform: "uppercase",
            }}>
              Welcome back, {displayName.split(" ")[0]}
            </span>
          </motion.div>

          {/* Main heading */}
          <motion.h1
            variants={fadeUp}
            style={{
              fontFamily:    "var(--condensed)",
              fontWeight:    900,
              fontSize:      "clamp(52px,9vw,128px)",
              color:         "var(--bone)",
              textTransform: "uppercase",
              letterSpacing: "-0.04em",
              lineHeight:    0.88,
              marginBottom:  "clamp(16px,3vh,28px)",
            }}
          >
            CASE<br/>
            <span style={{ color: "var(--blood)", fontWeight: 200, letterSpacing: "-0.01em" }}>
              LIBRARY
            </span>
          </motion.h1>

          {/* Blood-red rule */}
          <motion.div
            variants={fadeUp}
            style={{
              width:       "100%",
              height:      1,
              background:  "var(--bone-5)",
              marginBottom: "clamp(24px,4vh,40px)",
              position:    "relative",
              overflow:    "hidden",
            }}
          >
            <div
              ref={lineRef}
              style={{
                position:       "absolute",
                inset:          0,
                background:     "linear-gradient(to right, var(--blood), transparent)",
                transformOrigin: "left",
              }}
            />
          </motion.div>

          {/* Stats row */}
          <motion.div
            variants={staggerContainer}
            style={{
              display:  "flex",
              gap:      "clamp(24px,4vw,56px)",
              flexWrap: "wrap",
            }}
          >
            {[
              { label: "Total Cases",    value: totalCases,     accent: "var(--bone)"  },
              { label: "Available Now",  value: totalCases,     accent: "var(--vital)" },
              { label: "Sections",       value: "09",           accent: "var(--blood)" },
              { label: "Avg Score",      value: "—",            accent: "var(--bone-3)" },
            ].map((stat, i) => (
              <motion.div key={stat.label} variants={fadeUp}>
                <div style={{
                  fontFamily:    "var(--condensed)",
                  fontWeight:    900,
                  fontSize:      "clamp(36px,5vw,64px)",
                  color:         stat.accent,
                  letterSpacing: "-0.04em",
                  lineHeight:    1,
                }}>
                  {stat.value}
                </div>
                <div style={{
                  fontFamily:    "var(--mono)",
                  fontSize:      9,
                  color:         "var(--bone-5)",
                  letterSpacing: "0.16em",
                  textTransform: "uppercase",
                  marginTop:     4,
                }}>
                  {stat.label}
                </div>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      </div>

      {/* ── MARQUEE STRIP ───────────────────────────────────── */}
      <div style={{
        overflow:    "hidden",
        borderBottom: "1px solid var(--bone-5)",
        padding:     "11px 0",
        background:  "var(--ground-2)",
      }}>
        <div ref={marqueeRef} style={{ display: "flex", gap: 0, whiteSpace: "nowrap" }}>
          {marqueeItems.map((item, i) => (
            <span key={i} style={{
              fontFamily:    "var(--mono)",
              fontWeight:    400,
              fontSize:      9,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color:         item === "·" ? "var(--blood)" : "var(--bone-4)",
              padding:       "0 20px",
            }}>
              {item}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────
   PATIENT CASE FILE CARD
   Replaces the existing swipe/polaroid card aesthetic with an
   editorial case file — cold, clinical, Rick Owens archive feel.
──────────────────────────────────────────────────────────────── */
export function CaseFileCard({ patient, index, onClick }) {
  const [hovered, setHovered] = useState(false);

  const vitals = patient.vitals_json || {};
  const sectionColor = getSectionColor(patient.case_code);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.06, ease: [0.16, 1, 0.3, 1] }}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      onClick={onClick}
      style={{
        position:   "relative",
        background: "var(--ground-2)",
        border:     `1px solid ${hovered ? "var(--bone-4)" : "var(--bone-5)"}`,
        borderTop:  `2px solid ${hovered ? sectionColor : "var(--bone-5)"}`,
        cursor:     "pointer",
        transition: "border-color 0.25s, transform 0.25s",
        transform:  hovered ? "translateY(-3px)" : "translateY(0)",
        overflow:   "hidden",
      }}
    >
      {/* Case number watermark */}
      <div style={{
        position:      "absolute",
        top:           8,
        right:         12,
        fontFamily:    "var(--condensed)",
        fontWeight:    900,
        fontSize:      "clamp(48px,6vw,80px)",
        color:         "rgba(232,226,212,0.02)",
        lineHeight:    1,
        userSelect:    "none",
        pointerEvents: "none",
        letterSpacing: "-0.04em",
      }}>
        {String(index + 1).padStart(2, "0")}
      </div>

      <div style={{ padding: "clamp(16px,2.5vw,24px)" }}>
        {/* Header row */}
        <div style={{
          display:        "flex",
          alignItems:     "flex-start",
          justifyContent: "space-between",
          marginBottom:   14,
        }}>
          <div>
            <div style={{
              fontFamily:    "var(--mono)",
              fontSize:      8,
              color:         sectionColor,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              marginBottom:  6,
              opacity:       0.8,
            }}>
              {patient.case_code || `CASE-${String(index + 1).padStart(3, "0")}`}
            </div>
            <div style={{
              fontFamily:    "var(--condensed)",
              fontWeight:    700,
              fontSize:      "clamp(18px,2.2vw,24px)",
              color:         "var(--bone)",
              textTransform: "uppercase",
              letterSpacing: "-0.02em",
              lineHeight:    1.05,
            }}>
              {patient.name}
            </div>
          </div>
          {/* Gender + age badge */}
          <div style={{
            fontFamily:    "var(--mono)",
            fontSize:      9,
            color:         "var(--bone-4)",
            letterSpacing: "0.1em",
            textAlign:     "right",
            lineHeight:    1.8,
          }}>
            <div>{patient.age}Y</div>
            <div>{patient.sex?.toUpperCase()?.slice(0, 1) || "—"}</div>
          </div>
        </div>

        {/* Chief complaint */}
        {patient.chief_complaint && (
          <div style={{
            fontFamily:  "var(--serif)",
            fontStyle:   "italic",
            fontSize:    "clamp(12px,1.2vw,14px)",
            color:       "var(--bone-3)",
            lineHeight:  1.65,
            marginBottom: 18,
            borderLeft:  "1px solid var(--bone-5)",
            paddingLeft: 12,
          }}>
            "{patient.chief_complaint}"
          </div>
        )}

        {/* Vitals strip */}
        <div style={{
          display:  "flex",
          gap:      16,
          flexWrap: "wrap",
        }}>
          {[
            { label: "HR",   value: vitals.hr   ? `${vitals.hr}`    : "—", color: "var(--blood)" },
            { label: "BP",   value: vitals.bp   || "—",                     color: "var(--bone-3)" },
            { label: "SpO₂", value: vitals.spo2 ? `${vitals.spo2}%` : "—", color: "var(--vital)" },
            { label: "RR",   value: vitals.rr   ? `${vitals.rr}`    : "—", color: "var(--bone-4)" },
          ].map(v => (
            <div key={v.label}>
              <div style={{
                fontFamily:    "var(--condensed)",
                fontWeight:    700,
                fontSize:      "clamp(16px,2vw,22px)",
                color:         v.color,
                letterSpacing: "-0.03em",
                lineHeight:    1,
              }}>
                {v.value}
              </div>
              <div style={{
                fontFamily:    "var(--mono)",
                fontSize:      7,
                color:         "var(--bone-5)",
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                marginTop:     3,
              }}>
                {v.label}
              </div>
            </div>
          ))}
        </div>

        {/* CTA hover line */}
        <div style={{
          display:        "flex",
          alignItems:     "center",
          justifyContent: "space-between",
          marginTop:      20,
          paddingTop:     16,
          borderTop:      "1px solid var(--bone-5)",
        }}>
          <span style={{
            fontFamily:    "var(--mono)",
            fontSize:      9,
            color:         hovered ? sectionColor : "var(--bone-5)",
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            transition:    "color 0.25s",
          }}>
            {hovered ? "Begin Simulation →" : "Open Case File"}
          </span>
          <div style={{
            width:      hovered ? 32 : 16,
            height:     1,
            background: hovered ? sectionColor : "var(--bone-5)",
            transition: "width 0.4s cubic-bezier(0.16,1,0.3,1), background 0.25s",
          }}/>
        </div>
      </div>
    </motion.div>
  );
}

/* ── Utility: section color from case code ────────────────── */
function getSectionColor(caseCode = "") {
  const code = caseCode.toLowerCase();
  if (code.includes("abd") || code.includes("liv") || code.includes("hep")) return "var(--blood)";
  if (code.includes("resp") || code.includes("pulm") || code.includes("copd")) return "#8b5cf6";
  if (code.includes("card") || code.includes("heart") || code.includes("ccf"))  return "#f87171";
  if (code.includes("neph") || code.includes("kid") || code.includes("ckd"))    return "#f59e0b";
  if (code.includes("haem") || code.includes("blood") || code.includes("lym"))  return "var(--vital)";
  if (code.includes("endo") || code.includes("diab") || code.includes("thyro")) return "#fb923c";
  if (code.includes("rheu") || code.includes("sle") || code.includes("ra"))     return "#a78bfa";
  if (code.includes("neuro") || code.includes("nerve") || code.includes("cvd")) return "#34d399";
  return "var(--bone-3)";
}

/* ─────────────────────────────────────────────────────────────────
   SEARCH + FILTER BAR
──────────────────────────────────────────────────────────────── */
export function CaseSearchBar({ search, onSearch, filter, onFilter, sections = [] }) {
  const [focused, setFocused] = useState(false);

  return (
    <div style={{
      padding:        "clamp(16px,2.5vh,28px) clamp(24px,4vw,64px)",
      borderBottom:   "1px solid var(--bone-5)",
      display:        "flex",
      alignItems:     "center",
      gap:            16,
      flexWrap:       "wrap",
      background:     "var(--ground)",
      position:       "sticky",
      top:            52,
      zIndex:         30,
    }}>
      {/* Search field */}
      <div style={{
        flex:        1,
        minWidth:    200,
        display:     "flex",
        alignItems:  "center",
        gap:         10,
        borderBottom: `1px solid ${focused ? "var(--bone-3)" : "var(--bone-5)"}`,
        paddingBottom: 6,
        transition:  "border-color 0.25s",
      }}>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ opacity: 0.4, flexShrink: 0 }}>
          <circle cx="5.5" cy="5.5" r="4.5" stroke="currentColor" strokeWidth="1.2"/>
          <line x1="9" y1="9" x2="11.5" y2="11.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
        </svg>
        <input
          value={search}
          onChange={e => onSearch(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Search cases, diagnoses, symptoms…"
          style={{
            flex:          1,
            border:        "none",
            background:    "transparent",
            outline:       "none",
            fontFamily:    "var(--condensed)",
            fontWeight:    300,
            fontSize:      14,
            color:         "var(--bone)",
            letterSpacing: "0.01em",
          }}
        />
        {search && (
          <button
            onClick={() => onSearch("")}
            style={{
              all:     "unset",
              cursor:  "pointer",
              fontFamily: "var(--mono)",
              fontSize: 9,
              color:   "var(--bone-5)",
            }}
          >
            ✕
          </button>
        )}
      </div>

      {/* Case count */}
      <span style={{
        fontFamily:    "var(--mono)",
        fontSize:      9,
        color:         "var(--bone-5)",
        letterSpacing: "0.14em",
        textTransform: "uppercase",
        flexShrink:    0,
      }}>
        {sections} CASES
      </span>
    </div>
  );
} 