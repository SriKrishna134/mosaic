import React, { useState } from "react";
import { CASE } from "../data/caseStudy.js";
import { playAuscultation } from "../lib/audioSynth.js";

const SYSTEMS = [
  { id: "respiratory", label: "Respiratory" },
  { id: "cardiovascular", label: "Cardiovascular" },
];

function ListBlock({ lines }) {
  return (
    <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 8 }}>
      {lines.map((l, i) => (
        <li key={i} style={{ fontSize: 13.5, color: "var(--ink)", lineHeight: 1.7 }}>{l}</li>
      ))}
    </ul>
  );
}

function AuscultationBlock({ data, listenedIds, onListen }) {
  const [openId, setOpenId] = useState(null);
  return (
    <div>
      <p style={{ fontSize: 13.5, color: "var(--ink-soft)", lineHeight: 1.7, marginTop: 0 }}>{data.summary}</p>
      <div className="panel" style={{ padding: 14, marginBottom: 16 }}>
        <div style={{ fontSize: 11.5, color: "var(--ink-faint)", marginBottom: 8 }}>Added sounds</div>
        <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 6 }}>
          {data.added.map((l, i) => (
            <li key={i} style={{ fontSize: 13, color: "var(--ink)" }}>{l}</li>
          ))}
        </ul>
      </div>

      {data.hotspots && (
        <>
          <div style={{ fontSize: 11.5, color: "var(--ink-faint)", marginBottom: 8 }}>Listen at a site</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {data.hotspots.map((h) => {
              const isOpen = openId === h.id;
              return (
                <div key={h.id} className="panel" style={{ padding: "12px 14px" }}>
                  <button
                    onClick={() => { setOpenId(isOpen ? null : h.id); playAuscultation(h.sound); onListen(h.id); }}
                    style={{
                      display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%",
                      background: "none", border: "none", cursor: "pointer", padding: 0, textAlign: "left",
                    }}
                  >
                    <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{
                        width: 26, height: 26, borderRadius: "50%", display: "flex", alignItems: "center",
                        justifyContent: "center", background: "var(--teal-tint)", color: "var(--teal)", fontSize: 12,
                      }}>♪</span>
                      <span style={{ fontSize: 13.5, fontWeight: 500 }}>{h.area}</span>
                    </span>
                    <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      {listenedIds.includes(h.id) && <span className="chip chip-teal">Listened</span>}
                      <span style={{ fontSize: 12, color: "var(--teal)" }}>{isOpen ? "Hide" : "Play"}</span>
                    </span>
                  </button>
                  {isOpen && (
                    <p style={{ margin: "10px 0 0", paddingTop: 10, borderTop: "1px solid var(--line)", fontSize: 13, color: "var(--ink-soft)", lineHeight: 1.6 }}>
                      {h.text}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export default function SystemicExamView({ listenedIds, onListen, onDone }) {
  const [system, setSystem] = useState("respiratory");
  const data = CASE.systemic[system];
  const methods = Object.keys(data); // e.g. inspection, palpation, percussion, auscultation
  const [method, setMethod] = useState(methods[0]);

  const switchSystem = (id) => {
    setSystem(id);
    setMethod(Object.keys(CASE.systemic[id])[0]);
  };

  const methodLabels = {
    inspection: "Inspection", palpation: "Palpation",
    percussion: "Percussion", auscultation: "Auscultation",
  };

  return (
    <div style={{ maxWidth: 780, margin: "0 auto", padding: "36px 28px 28px" }} className="enter">
      <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 700, letterSpacing: "-0.01em" }}>Systemic examination</h2>
      <p style={{ fontSize: 13, color: "var(--ink-soft)", marginTop: 4, marginBottom: 22 }}>
        Choose a system, then a method of examination.
      </p>

      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {SYSTEMS.map((s) => (
          <button
            key={s.id}
            className="btn"
            style={system === s.id ? { borderColor: "var(--sage)", background: "var(--sage-tint)", color: "var(--sage-strong)" } : {}}
            onClick={() => switchSystem(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", gap: 6, borderBottom: "1px solid var(--line)", marginBottom: 18 }}>
        {methods.map((m) => (
          <button
            key={m}
            onClick={() => setMethod(m)}
            style={{
              padding: "9px 4px", marginRight: 18, border: "none", background: "none", cursor: "pointer",
              fontSize: 13, fontWeight: method === m ? 600 : 400,
              color: method === m ? "var(--ink)" : "var(--ink-faint)",
              borderBottom: `2px solid ${method === m ? "var(--sage)" : "transparent"}`,
            }}
          >
            {methodLabels[m]}
          </button>
        ))}
      </div>

      <div className="card" style={{ padding: "20px 22px", minHeight: 220 }}>
        {method === "auscultation" ? (
          <AuscultationBlock data={data.auscultation} listenedIds={listenedIds} onListen={onListen} />
        ) : (
          <ListBlock lines={data[method]} />
        )}
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 26 }}>
        <button className="btn btn-primary" onClick={onDone}>
          Move to investigations →
        </button>
      </div>
    </div>
  );
}
