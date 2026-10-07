import React from "react";
import { CASE } from "../data/caseStudy.js";

function BedsideMark() {
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" fill="none">
      <path
        d="M28 96 L28 54 Q28 44 38 44 L70 44 Q80 44 80 54 L80 96"
        stroke="var(--sage)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"
      />
      <path d="M22 96 H86" stroke="var(--sage)" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M28 70 H80" stroke="var(--sage)" strokeWidth="1.2" opacity="0.5" />
      <path
        d="M6 32 H24 L28 22 L34 42 L40 12 L46 32 L52 24 L58 32 H68"
        stroke="var(--teal)" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round"
      />
    </svg>
  );
}

export default function IntroScreen({ onBegin }) {
  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: "64px 28px" }} className="enter">
      <BedsideMark />
      <div style={{ fontSize: 12.5, color: "var(--ink-faint)", marginTop: 22, marginBottom: 8 }}>
        Respiratory medicine · Long case
      </div>
      <h1
        style={{
          fontFamily: "var(--font-ui)", fontWeight: 700, fontSize: 32,
          letterSpacing: "-0.02em", margin: "0 0 14px", color: "var(--ink)", lineHeight: 1.2,
        }}
      >
        {CASE.patient.name}, {CASE.patient.age}
      </h1>
      <p style={{ fontFamily: "var(--font-voice)", fontStyle: "italic", fontSize: 18, color: "var(--ink-soft)", lineHeight: 1.7, margin: "0 0 28px" }}>
        "{CASE.openingLine}"
      </p>

      <div className="card" style={{ padding: 20, marginBottom: 32 }}>
        <div style={{ fontSize: 12, color: "var(--ink-faint)", marginBottom: 10 }}>Presenting complaints</div>
        <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 6 }}>
          {CASE.chiefComplaints.map((c, i) => (
            <li key={i} style={{ fontSize: 14, color: "var(--ink)" }}>{c}</li>
          ))}
        </ul>
      </div>

      <p style={{ fontSize: 13.5, color: "var(--ink-soft)", lineHeight: 1.7, marginBottom: 28 }}>
        Work through the encounter in order: take a history, examine the patient generally
        and system by system, order the investigations you need, then commit to a diagnosis.
        Nothing here is scored until you submit at the end — take your time.
      </p>

      <button className="btn btn-primary" onClick={onBegin} style={{ padding: "12px 22px", fontSize: 14 }}>
        Begin the encounter
      </button>
    </div>
  );
}
