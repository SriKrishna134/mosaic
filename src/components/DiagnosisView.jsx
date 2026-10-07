import React, { useState } from "react";

export default function DiagnosisView({ onSubmit }) {
  const [diagnosis, setDiagnosis] = useState("");
  const [oxygen, setOxygen] = useState("");
  const [pharma, setPharma] = useState("");
  const [escalation, setEscalation] = useState("");

  const canSubmit = diagnosis.trim().length > 0;

  return (
    <div style={{ maxWidth: 700, margin: "0 auto", padding: "36px 28px 60px" }} className="enter">
      <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 700, letterSpacing: "-0.01em" }}>Diagnosis & management</h2>
      <p style={{ fontSize: 13, color: "var(--ink-soft)", marginTop: 4, marginBottom: 24 }}>
        Commit to a final diagnosis, then outline how you'd manage this admission.
      </p>

      <div style={{ marginBottom: 18 }}>
        <label style={{ fontSize: 12.5, fontWeight: 600, display: "block", marginBottom: 6 }}>Final diagnosis</label>
        <textarea
          className="field"
          placeholder="State the complete diagnosis, including any complications you'd expect to name."
          value={diagnosis}
          onChange={(e) => setDiagnosis(e.target.value)}
        />
      </div>

      <div style={{ marginBottom: 18 }}>
        <label style={{ fontSize: 12.5, fontWeight: 600, display: "block", marginBottom: 6 }}>Oxygen therapy</label>
        <textarea className="field" style={{ minHeight: 60 }} placeholder="Device, target range, and why."
          value={oxygen} onChange={(e) => setOxygen(e.target.value)} />
      </div>

      <div style={{ marginBottom: 18 }}>
        <label style={{ fontSize: 12.5, fontWeight: 600, display: "block", marginBottom: 6 }}>Initial pharmacotherapy</label>
        <textarea className="field" style={{ minHeight: 60 }} placeholder="Bronchodilators, steroids, antibiotics."
          value={pharma} onChange={(e) => setPharma(e.target.value)} />
      </div>

      <div style={{ marginBottom: 26 }}>
        <label style={{ fontSize: 12.5, fontWeight: 600, display: "block", marginBottom: 6 }}>Escalation trigger</label>
        <textarea className="field" style={{ minHeight: 60 }} placeholder="When would you escalate respiratory support, and to what?"
          value={escalation} onChange={(e) => setEscalation(e.target.value)} />
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button
          className="btn btn-primary"
          disabled={!canSubmit}
          onClick={() => onSubmit({ diagnosis, oxygen, pharma, escalation })}
        >
          Submit for review →
        </button>
      </div>
    </div>
  );
}
