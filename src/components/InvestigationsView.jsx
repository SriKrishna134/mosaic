import React, { useState } from "react";
import { CASE } from "../data/caseStudy.js";

export default function InvestigationsView({ ordered, onOrder, onDone }) {
  const [openId, setOpenId] = useState(null);

  return (
    <div style={{ maxWidth: 780, margin: "0 auto", padding: "36px 28px 28px" }} className="enter">
      <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 700, letterSpacing: "-0.01em" }}>Investigations</h2>
      <p style={{ fontSize: 13, color: "var(--ink-soft)", marginTop: 4, marginBottom: 22 }}>
        Order what you need. Each result opens once requested.
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {CASE.investigations.map((inv) => {
          const isOrdered = ordered.includes(inv.id);
          const isOpen = openId === inv.id;
          return (
            <div key={inv.id} className="card" style={{ padding: "16px 18px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: 14.5, fontWeight: 600 }}>{inv.label}</span>
                {isOrdered ? (
                  <button className="btn btn-sm" onClick={() => setOpenId(isOpen ? null : inv.id)}>
                    {isOpen ? "Hide result" : "View result"}
                  </button>
                ) : (
                  <button className="btn btn-primary btn-sm" onClick={() => { onOrder(inv.id); setOpenId(inv.id); }}>
                    Order
                  </button>
                )}
              </div>
              {isOrdered && isOpen && (
                <div className="enter" style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--line)" }}>
                  <div style={{ fontSize: 11.5, color: "var(--ink-faint)", marginBottom: 5 }}>Result</div>
                  <p style={{ margin: "0 0 12px", fontSize: 13.5, color: "var(--ink)", lineHeight: 1.7 }}>{inv.result}</p>
                  <div style={{ fontSize: 11.5, color: "var(--ink-faint)", marginBottom: 5 }}>Interpretation</div>
                  <p style={{ margin: 0, fontSize: 13.5, color: "var(--sage-strong)", lineHeight: 1.7 }}>{inv.interpretation}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 26 }}>
        <button className="btn btn-primary" onClick={onDone}>
          Move to diagnosis →
        </button>
      </div>
    </div>
  );
}
