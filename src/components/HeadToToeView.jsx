import React, { useState } from "react";
import { CASE } from "../data/caseStudy.js";
import Avatar3DPlaceholder from "./Avatar3DPlaceholder.jsx";

export default function HeadToToeView({ reviewed, onReview, onDone }) {
  const [openId, setOpenId] = useState(CASE.headToToe[0].id);
  const openItem = CASE.headToToe.find((f) => f.id === openId);

  return (
    <div style={{ maxWidth: 940, margin: "0 auto", padding: "36px 28px 28px" }} className="enter">
      <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 700, letterSpacing: "-0.01em" }}>Head-to-toe inspection</h2>
      <p style={{ fontSize: 13, color: "var(--ink-soft)", marginTop: 4, marginBottom: 22 }}>
        Visible signs of chronic hyperinflation and right heart strain.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "260px 1fr", gap: 24 }}>
        <Avatar3DPlaceholder highlightLabel={openItem?.label} />

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {CASE.headToToe.map((item) => {
            const isOpen = item.id === openId;
            return (
              <div key={item.id} className="panel" style={{ padding: "14px 16px" }}>
                <button
                  onClick={() => { setOpenId(item.id); onReview(item.id); }}
                  style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    width: "100%", background: "none", border: "none", cursor: "pointer",
                    padding: 0, textAlign: "left",
                  }}
                >
                  <span style={{ fontSize: 14, fontWeight: 500 }}>{item.label}</span>
                  <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {reviewed.includes(item.id) && <span className="chip chip-sage">Reviewed</span>}
                    <span style={{ fontSize: 12, color: "var(--sage)" }}>{isOpen ? "Hide" : "View"}</span>
                  </span>
                </button>
                {isOpen && (
                  <p style={{ margin: "12px 0 0", paddingTop: 12, borderTop: "1px solid var(--line)", fontSize: 13.5, color: "var(--ink-soft)", lineHeight: 1.7 }}>
                    {item.detail}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 26 }}>
        <button className="btn btn-primary" onClick={onDone}>
          Move to systemic examination →
        </button>
      </div>
    </div>
  );
}
