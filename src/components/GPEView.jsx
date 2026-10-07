import React from "react";
import { CASE } from "../data/caseStudy.js";
import ExamChecklist from "./ExamChecklist.jsx";

export default function GPEView({ answers, onAnswer, onDone }) {
  const { decubitus, findings } = CASE.gpe;

  return (
    <div style={{ maxWidth: 780, margin: "0 auto", padding: "36px 28px 28px" }} className="enter">
      <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 700, letterSpacing: "-0.01em" }}>
        General physical examination
      </h2>
      <p style={{ fontSize: 13, color: "var(--ink-soft)", marginTop: 4, marginBottom: 22 }}>
        Open each finding to examine it, then classify what you observe.
      </p>

      <div className="card" style={{ padding: "18px 20px", marginBottom: 22, borderLeft: "3px solid var(--teal)" }}>
        <div style={{ fontSize: 11.5, color: "var(--teal)", marginBottom: 6 }}>General decubitus</div>
        <p style={{ margin: 0, fontSize: 13.5, color: "var(--ink)", lineHeight: 1.7 }}>{decubitus.finding}</p>
      </div>

      <ExamChecklist items={findings} answers={answers} onAnswer={onAnswer} />

      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 26 }}>
        <button className="btn btn-primary" onClick={onDone}>
          Move to head-to-toe →
        </button>
      </div>
    </div>
  );
}
