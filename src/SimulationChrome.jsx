/**
 * MediSim — SimulationChrome.jsx
 * Direction: Raw. Visceral. Clinical severity. Rick Owens performance garments.
 * The chat window feels like a surgical theatre intercom.
 * The stage nav feels ceremonial — each stage you commit to, not just click.
 *
 * Exports:
 *   - SimChatWindow       — drop-in for the floating chat panel
 *   - CeremonialStageNav  — drop-in for stage navigation (left sidebar style)
 *   - SimTopBar           — redesigned top bar for simulation
 */

import { useRef, useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

const EASE_EXPO = [0.16, 1, 0.3, 1];

/* ─────────────────────────────────────────────────────────────────
   SIM CHAT WINDOW
   Props: messages, loading, input, setInput, sendMessage,
          patient, stage (label string), onStageClick
──────────────────────────────────────────────────────────────── */
export function SimChatWindow({
  messages = [],
  loading = false,
  input = "",
  setInput,
  sendMessage,
  patient,
  stageLabel = "",
}) {
  const chatEndRef = useRef(null);
  const inputRef   = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div style={{
      position:        "absolute",
      top:             16,
      left:            "50%",
      transform:       "translateX(-50%)",
      width:           "min(640px, calc(100vw - 32px))",
      maxHeight:       "calc(100vh - 180px)",
      background:      "var(--ground)",
      border:          "1px solid var(--bone-5)",
      borderTop:       "2px solid var(--blood)",
      display:         "flex",
      flexDirection:   "column",
      overflow:        "hidden",
      zIndex:          5,
      boxShadow:       "0 24px 64px rgba(0,0,0,0.9), 0 4px 12px rgba(0,0,0,1)",
    }}>
      {/* ── Titlebar ────────────────────────────────────────── */}
      <div style={{
        padding:        "10px 16px 9px",
        borderBottom:   "1px solid var(--bone-5)",
        display:        "flex",
        alignItems:     "center",
        justifyContent: "space-between",
        flexShrink:     0,
        background:     "var(--ground-2)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {/* Pulsing status */}
          <div style={{
            width:      6,
            height:     6,
            borderRadius: "50%",
            background: loading ? "var(--amber)" : "var(--vital)",
            animation:  loading ? "pulse 1.2s ease-in-out infinite" : "vitalPulse 3s ease-in-out infinite",
            flexShrink: 0,
          }}/>
          <span style={{
            fontFamily:    "var(--mono)",
            fontSize:      9,
            color:         "var(--bone-4)",
            letterSpacing: "0.16em",
            textTransform: "uppercase",
          }}>
            {patient?.name?.toUpperCase() || "PATIENT"} ·{" "}
            <span style={{ color: loading ? "var(--amber)" : "var(--bone-5)" }}>
              {loading ? "RESPONDING…" : stageLabel.toUpperCase()}
            </span>
          </span>
        </div>

        {/* Vitals mini in titlebar */}
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          {[
            { l: "HR",  v: patient?.vitals_json?.hr    ? `${patient.vitals_json.hr}` : "—", c: "var(--blood)" },
            { l: "SpO₂",v: patient?.vitals_json?.spo2  ? `${patient.vitals_json.spo2}%`: "—", c: "var(--vital)" },
          ].map(({ l, v, c }) => (
            <div key={l} style={{ display: "flex", alignItems: "baseline", gap: 3 }}>
              <span style={{ fontFamily: "var(--mono)", fontSize: 7, color: "var(--bone-5)", letterSpacing: "0.1em" }}>
                {l}
              </span>
              <span style={{ fontFamily: "var(--condensed)", fontWeight: 700, fontSize: 13, color: c, letterSpacing: "-0.02em", lineHeight: 1 }}>
                {v}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Messages ─────────────────────────────────────────── */}
      <div style={{
        flex:       1,
        overflowY:  "auto",
        padding:    "20px 20px 10px",
        display:    "flex",
        flexDirection: "column",
        gap:        0,
        scrollbarWidth: "thin",
        scrollbarColor: "var(--bone-5) transparent",
      }}>
        {messages.map((msg, i) => (
          <ChatMessage key={i} msg={msg} patient={patient} prev={messages[i - 1]}/>
        ))}

        {loading && <TypingIndicator patient={patient}/>}
        <div ref={chatEndRef}/>
      </div>

      {/* ── Input bar ────────────────────────────────────────── */}
      <div style={{
        borderTop:    "1px solid var(--bone-5)",
        padding:      "12px 14px 14px",
        display:      "flex",
        gap:          10,
        alignItems:   "flex-end",
        flexShrink:   0,
        background:   "var(--ground-2)",
      }}>
        <div style={{
          flex:        1,
          display:     "flex",
          alignItems:  "flex-end",
          background:  "var(--ground)",
          border:      "1px solid var(--bone-5)",
          padding:     "8px 14px",
          gap:         8,
        }}>
          {/* Crosshair icon */}
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none"
            style={{ opacity: 0.2, flexShrink: 0, marginBottom: 2, alignSelf: "center" }}>
            <circle cx="5" cy="5" r="4" stroke="currentColor" strokeWidth="0.8"/>
            <line x1="5" y1="0" x2="5" y2="3" stroke="currentColor" strokeWidth="0.8"/>
            <line x1="5" y1="7" x2="5" y2="10" stroke="currentColor" strokeWidth="0.8"/>
            <line x1="0" y1="5" x2="3" y2="5" stroke="currentColor" strokeWidth="0.8"/>
            <line x1="7" y1="5" x2="10" y2="5" stroke="currentColor" strokeWidth="0.8"/>
          </svg>
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask the patient a question…"
            rows={1}
            style={{
              flex:        1,
              border:      "none",
              background:  "transparent",
              outline:     "none",
              resize:      "none",
              fontFamily:  "var(--condensed)",
              fontWeight:  300,
              fontSize:    14,
              color:       "var(--bone)",
              lineHeight:  1.5,
              maxHeight:   100,
              overflowY:   "auto",
              padding:     0,
              letterSpacing: "0.01em",
            }}
          />
        </div>

        <button
          onClick={sendMessage}
          disabled={loading || !input.trim()}
          style={{
            width:      36,
            height:     36,
            background: (loading || !input.trim()) ? "var(--ground-3)" : "var(--blood)",
            border:     "1px solid",
            borderColor: (loading || !input.trim()) ? "var(--bone-5)" : "var(--blood)",
            cursor:     (loading || !input.trim()) ? "not-allowed" : "pointer",
            display:    "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            transition: "background 0.2s, border-color 0.2s",
          }}
        >
          {loading ? (
            <div style={{
              width: 12, height: 12,
              border: "1.5px solid rgba(255,255,255,0.3)",
              borderTopColor: "white",
              borderRadius: "50%",
              animation: "spin 0.7s linear infinite",
            }}/>
          ) : (
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M6 10V2M2 6L6 2L10 6" stroke="white" strokeWidth="1.4"
                strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}

/* ── Single chat message ─────────────────────────────────────────*/
function ChatMessage({ msg, patient, prev }) {
  const isPatient = msg.role === "assistant";
  const isPrevSame = prev?.role === msg.role;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE_EXPO }}
      style={{
        display:       "flex",
        flexDirection: isPatient ? "row" : "row-reverse",
        gap:           10,
        marginBottom:  isPrevSame ? 4 : 16,
        alignItems:    "flex-end",
      }}
    >
      {/* Role indicator */}
      {!isPrevSame && (
        <div style={{
          flexShrink:  0,
          width:       24,
          marginBottom: 0,
        }}>
          <div style={{
            fontFamily:    "var(--mono)",
            fontSize:      7,
            color:         isPatient ? "var(--bone-4)" : "var(--blood)",
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            textAlign:     isPatient ? "left" : "right",
            marginBottom:  4,
            opacity:       0.7,
          }}>
            {isPatient ? (patient?.name?.split(" ")[0] || "PT") : "DR"}
          </div>
        </div>
      )}

      {/* Bubble */}
      <div style={{
        maxWidth:    "80%",
        padding:     "10px 14px",
        background:  isPatient ? "var(--ground-3)" : "var(--bone)",
        border:      `1px solid ${isPatient ? "var(--bone-5)" : "transparent"}`,
        borderRadius: 0,
        borderTopLeftRadius:  isPatient ? 0 : 6,
        borderTopRightRadius: isPatient ? 6 : 0,
        borderBottomLeftRadius:  6,
        borderBottomRightRadius: 6,
        alignSelf:   isPatient ? "flex-start" : "flex-end",
      }}>
        <span style={{
          fontFamily:  isPatient ? "var(--serif)" : "var(--condensed)",
          fontStyle:   isPatient ? "italic" : "normal",
          fontWeight:  isPatient ? 300 : 400,
          fontSize:    isPatient ? 14 : 13,
          color:       isPatient ? "var(--bone-2)" : "var(--ground)",
          lineHeight:  1.7,
          letterSpacing: isPatient ? "-0.005em" : "0.01em",
        }}>
          {msg.content}
        </span>
      </div>
    </motion.div>
  );
}

/* ── Typing indicator ──────────────────────────────────────── */
function TypingIndicator({ patient }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}
    >
      <div style={{
        fontFamily:    "var(--mono)",
        fontSize:      7,
        color:         "var(--bone-5)",
        letterSpacing: "0.14em",
        textTransform: "uppercase",
      }}>
        {patient?.name?.split(" ")[0] || "PT"}
      </div>
      <div style={{
        padding:     "10px 16px",
        background:  "var(--ground-3)",
        border:      "1px solid var(--bone-5)",
        display:     "flex",
        gap:         6,
        alignItems:  "center",
      }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            width:     4,
            height:    4,
            borderRadius: "50%",
            background: "var(--blood)",
            animation: `typingDot 1.4s ${i * 0.16}s ease-in-out infinite`,
          }}/>
        ))}
      </div>
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────────────────────
   CEREMONIAL STAGE NAVIGATION
   Shown as a floating left-side panel or bottom strip.
   Props: stages (array), currentStage, onSelectStage, stageIdx
──────────────────────────────────────────────────────────────── */
export function CeremonialStageNav({ stages = [], currentStage, onSelectStage, stageIdx = 0 }) {
  const [expanded, setExpanded] = useState(false);

  const currentStageObj = stages.find(s => s.id === currentStage);
  const progress = stages.length > 0 ? (stageIdx / (stages.length - 1)) * 100 : 0;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: EASE_EXPO, delay: 0.2 }}
        style={{
          position:  "absolute",
          left:      12,
          top:       12,
          bottom:    0,
          width:     expanded ? 240 : 48,
          transition: "width 0.4s cubic-bezier(0.16,1,0.3,1)",
          zIndex:    15,
          overflow:  "hidden",
        }}
        onMouseEnter={() => setExpanded(true)}
        onMouseLeave={() => setExpanded(false)}
      >
        <div style={{
          height:     "100%",
          background: "rgba(13,12,11,0.96)",
          backdropFilter: "blur(20px)",
          border:     "1px solid var(--bone-5)",
          borderTop:  "2px solid var(--blood)",
          display:    "flex",
          flexDirection: "column",
          overflow:   "hidden",
        }}>
          {/* Progress line */}
          <div style={{
            position:   "absolute",
            left:       0,
            top:        2,
            bottom:     0,
            width:      1,
            background: "var(--bone-5)",
          }}>
            <div style={{
              position:   "absolute",
              top:        0,
              left:       0,
              width:      "100%",
              height:     `${progress}%`,
              background: "var(--vital)",
              transition: "height 0.6s cubic-bezier(0.16,1,0.3,1)",
            }}/>
          </div>

          {/* Collapsed: show current stage number */}
          {!expanded && (
            <div style={{
              flex:           1,
              display:        "flex",
              flexDirection:  "column",
              alignItems:     "center",
              paddingTop:     16,
              gap:            8,
            }}>
              <span style={{
                fontFamily:    "var(--mono)",
                fontSize:      9,
                color:         "var(--blood)",
                letterSpacing: "0.1em",
                writingMode:   "vertical-rl",
                textOrientation: "mixed",
                textTransform: "uppercase",
              }}>
                {currentStageObj?.label || "Stage"}
              </span>
              <div style={{
                fontFamily:    "var(--condensed)",
                fontWeight:    900,
                fontSize:      16,
                color:         "var(--bone-3)",
                letterSpacing: "-0.03em",
              }}>
                {stageIdx + 1}/{stages.length}
              </div>
            </div>
          )}

          {/* Expanded: full stage list */}
          {expanded && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
              style={{ flex: 1, overflowY: "auto", padding: "14px 0 14px 12px" }}
            >
              {/* Header */}
              <div style={{
                fontFamily:    "var(--mono)",
                fontSize:      8,
                color:         "var(--bone-5)",
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                marginBottom:  16,
                paddingLeft:   8,
              }}>
                Clinical Stages
              </div>

              {stages.map((stage, i) => {
                const done   = i < stageIdx;
                const active = stage.id === currentStage;
                return (
                  <button
                    key={stage.id}
                    onClick={() => onSelectStage(stage.id)}
                    style={{
                      all:         "unset",
                      display:     "flex",
                      alignItems:  "center",
                      gap:         10,
                      width:       "calc(100% - 8px)",
                      padding:     "8px 8px 8px 8px",
                      cursor:      "pointer",
                      borderLeft:  `2px solid ${active ? "var(--blood)" : done ? "var(--vital)" : "transparent"}`,
                      background:  active ? "rgba(204,34,0,0.04)" : "transparent",
                      transition:  "background 0.2s, border-color 0.2s",
                      marginBottom: 2,
                    }}
                    onMouseEnter={e => { if (!active) e.currentTarget.style.background = "rgba(232,226,212,0.02)"; }}
                    onMouseLeave={e => { if (!active) e.currentTarget.style.background = "transparent"; }}
                  >
                    {/* Stage icon */}
                    <span style={{
                      fontSize:   12,
                      opacity:    done ? 0.4 : active ? 1 : 0.5,
                      flexShrink: 0,
                      width:      18,
                      textAlign:  "center",
                    }}>
                      {done ? "✓" : stage.icon}
                    </span>

                    {/* Label */}
                    <span style={{
                      fontFamily:     "var(--condensed)",
                      fontWeight:     active ? 700 : 400,
                      fontSize:       12,
                      color:          active ? "var(--bone)" : done ? "var(--bone-4)" : "var(--bone-3)",
                      textTransform:  "uppercase",
                      letterSpacing:  "-0.01em",
                      textDecoration: done ? "line-through" : "none",
                      textDecorationColor: "var(--bone-5)",
                      whiteSpace:     "nowrap",
                      overflow:       "hidden",
                      textOverflow:   "ellipsis",
                      transition:     "color 0.2s",
                    }}>
                      {stage.label}
                    </span>

                    {/* Active indicator */}
                    {active && (
                      <div style={{
                        marginLeft:  "auto",
                        width:       4,
                        height:      4,
                        borderRadius: "50%",
                        background:  "var(--blood)",
                        flexShrink:  0,
                        animation:   "bloodPulse 2.5s ease-in-out infinite",
                      }}/>
                    )}
                  </button>
                );
              })}
            </motion.div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

/* ─────────────────────────────────────────────────────────────────
   SIM TOP BAR — leaner, more severe
   Props: patient, onExit, onSubmitDx, vitals, onVitalsClick,
          loading, stageLabel
──────────────────────────────────────────────────────────────── */
export function SimTopBar({
  patient,
  onExit,
  onSubmitDx,
  vitals = {},
  onVitalsClick,
  loading = false,
  stageLabel = "",
}) {
  return (
    <header style={{
      position:        "relative",
      zIndex:          20,
      height:          48,
      display:         "flex",
      alignItems:      "center",
      padding:         "0 14px",
      justifyContent:  "space-between",
      background:      "rgba(13,12,11,0.95)",
      backdropFilter:  "blur(24px)",
      borderBottom:    "1px solid var(--bone-5)",
      gap:             12,
    }}>
      {/* LEFT */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <button
          onClick={onExit}
          style={{
            all:           "unset",
            cursor:        "pointer",
            fontFamily:    "var(--mono)",
            fontSize:      9,
            color:         "var(--bone-4)",
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            padding:       "5px 0",
            borderBottom:  "1px solid transparent",
            transition:    "color 0.2s, border-color 0.2s",
            flexShrink:    0,
          }}
          onMouseEnter={e => {
            e.currentTarget.style.color = "var(--bone)";
            e.currentTarget.style.borderBottomColor = "var(--bone)";
          }}
          onMouseLeave={e => {
            e.currentTarget.style.color = "var(--bone-4)";
            e.currentTarget.style.borderBottomColor = "transparent";
          }}
        >
          ← EXIT
        </button>

        <div style={{ width: 1, height: 20, background: "var(--bone-5)" }}/>

        {/* Current stage */}
        <span style={{
          fontFamily:    "var(--mono)",
          fontSize:      9,
          color:         "var(--bone-4)",
          letterSpacing: "0.14em",
          textTransform: "uppercase",
        }}>
          {stageLabel || "SIMULATION"}
        </span>
      </div>

      {/* CENTER — patient name */}
      <div style={{
        position:    "absolute",
        left:        "50%",
        transform:   "translateX(-50%)",
        display:     "flex",
        alignItems:  "center",
        gap:         8,
      }}>
        <div style={{
          width:      5,
          height:     5,
          borderRadius: "50%",
          background: loading ? "var(--amber)" : "var(--vital)",
          animation:  "pulse 2s ease-in-out infinite",
          flexShrink: 0,
        }}/>
        <span style={{
          fontFamily:    "var(--mono)",
          fontSize:      9,
          color:         "var(--bone-4)",
          letterSpacing: "0.14em",
          textTransform: "uppercase",
          whiteSpace:    "nowrap",
        }}>
          {patient?.name?.toUpperCase() || "PATIENT"}
          {patient?.age ? ` · ${patient.age}Y` : ""}
          {patient?.sex ? ` · ${patient.sex?.slice(0, 1)?.toUpperCase()}` : ""}
        </span>
      </div>

      {/* RIGHT */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {/* Vitals quick read */}
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          {[
            { l: "HR",   v: vitals.hr   ? `${vitals.hr}`    : "—",   c: "var(--blood)" },
            { l: "SpO₂", v: vitals.spo2 ? `${vitals.spo2}%` : "—",   c: "var(--vital)" },
          ].map(({ l, v, c }) => (
            <button
              key={l}
              onClick={onVitalsClick}
              style={{
                all:    "unset",
                cursor: "pointer",
                display: "flex",
                alignItems: "baseline",
                gap: 3,
              }}
            >
              <span style={{ fontFamily: "var(--mono)", fontSize: 7, color: "var(--bone-5)", letterSpacing: "0.1em" }}>
                {l}
              </span>
              <span style={{ fontFamily: "var(--condensed)", fontWeight: 700, fontSize: 13, color: c, letterSpacing: "-0.02em" }}>
                {v}
              </span>
            </button>
          ))}
        </div>

        <div style={{ width: 1, height: 20, background: "var(--bone-5)" }}/>

        <button
          onClick={onSubmitDx}
          style={{
            all:           "unset",
            cursor:        "pointer",
            fontFamily:    "var(--mono)",
            fontSize:      9,
            color:         "var(--vital)",
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            padding:       "5px 0",
            borderBottom:  "1px solid transparent",
            transition:    "border-color 0.2s",
          }}
          onMouseEnter={e => { e.currentTarget.style.borderBottomColor = "var(--vital)"; }}
          onMouseLeave={e => { e.currentTarget.style.borderBottomColor = "transparent"; }}
        >
          SUBMIT DX →
        </button>
      </div>
    </header>
  );
} 