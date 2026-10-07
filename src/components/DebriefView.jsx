import React from "react";
import { CASE } from "../data/caseStudy.js";

function ScoreBar({ label, value, color }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
        <span style={{ fontSize: 13, color: "var(--ink-soft)" }}>{label}</span>
        <span style={{ fontSize: 13, fontWeight: 600 }}>{value}%</span>
      </div>
      <div style={{ height: 6, borderRadius: 6, background: "var(--surface-2)", overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${value}%`, background: color, borderRadius: 6, transition: "width .8s ease" }} />
      </div>
    </div>
  );
}

export default function DebriefView({ score, answers, onRestart }) {
  const findLabel = (id) => CASE.gpe.findings.find((f) => f.id === id)?.label
    || [...CASE.core, ...CASE.gated].find((t) => t.id === id)?.label
    || id;

  return (
    <div style={{ maxWidth: 780, margin: "0 auto", padding: "36px 28px 60px" }} className="enter">
      <h2 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 700, letterSpacing: "-0.01em" }}>Case review</h2>
      <p style={{ fontSize: 13, color: "var(--ink-soft)", marginTop: 4, marginBottom: 26 }}>
        A summary of how the encounter went, and the model answer for this case.
      </p>

      <div className="card" style={{ padding: "22px 24px", marginBottom: 20 }}>
        <div style={{ fontSize: 12, color: "var(--ink-faint)", marginBottom: 4 }}>Overall</div>
        <div style={{ fontSize: 40, fontWeight: 700, color: "var(--sage-strong)", marginBottom: 18 }}>{score.overall}%</div>
        <ScoreBar label="History" value={score.historyScore} color="var(--sage)" />
        <ScoreBar label="Examination" value={score.examScore} color="var(--teal)" />
        <ScoreBar label="Diagnosis" value={score.diagnosisScore} color="var(--amber)" />
      </div>

      {score.criticalMissed.length > 0 && (
        <div className="card" style={{ padding: "18px 20px", marginBottom: 16, borderLeft: "3px solid var(--rose)" }}>
          <div style={{ fontSize: 12.5, color: "var(--rose)", marginBottom: 8 }}>Critical inquiries missed</div>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {score.criticalMissed.map((id) => (
              <li key={id} style={{ fontSize: 13.5, marginBottom: 4 }}>{findLabel(id)}</li>
            ))}
          </ul>
        </div>
      )}

      {score.signsWrong.length > 0 && (
        <div className="card" style={{ padding: "18px 20px", marginBottom: 16, borderLeft: "3px solid var(--amber)" }}>
          <div style={{ fontSize: 12.5, color: "var(--amber)", marginBottom: 8 }}>Signs worth rechecking</div>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {score.signsWrong.map((id) => (
              <li key={id} style={{ fontSize: 13.5, marginBottom: 4 }}>{findLabel(id)}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="card" style={{ padding: "20px 22px", marginBottom: 16, borderLeft: "3px solid var(--sage)" }}>
        <div style={{ fontSize: 12.5, color: "var(--sage-strong)", marginBottom: 8 }}>Model diagnosis</div>
        <p style={{ margin: "0 0 14px", fontSize: 14, lineHeight: 1.7 }}>{CASE.diagnosis.correct}</p>
        <div style={{ fontSize: 12, color: "var(--ink-faint)", marginBottom: 4 }}>Your answer</div>
        <p style={{ margin: 0, fontSize: 13.5, color: "var(--ink-soft)", fontStyle: "italic" }}>
          {answers?.diagnosis || "—"}
        </p>
      </div>

      <div className="card" style={{ padding: "20px 22px", marginBottom: 26 }}>
        <div style={{ fontSize: 12.5, color: "var(--ink-faint)", marginBottom: 10 }}>Model management</div>
        <div style={{ fontSize: 13.5, marginBottom: 8 }}><b>Oxygen:</b> {CASE.diagnosis.management.oxygen}</div>
        <div style={{ fontSize: 13.5, marginBottom: 8 }}>
          <b>Pharmacotherapy:</b>
          <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
            {CASE.diagnosis.management.pharmacotherapy.map((p, i) => <li key={i} style={{ marginBottom: 4 }}>{p}</li>)}
          </ul>
        </div>
        <div style={{ fontSize: 13.5 }}><b>Escalation:</b> {CASE.diagnosis.management.escalation}</div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button className="btn btn-primary" onClick={onRestart}>Start again</button>
      </div>
    </div>
  );
}
