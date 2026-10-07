import React, { useState } from "react";

/**
 * items: [{ id, label, status: 'present'|'absent', detail, trap? }]
 * onAnswer(id, 'present'|'absent')
 */
export default function ExamChecklist({ items, answers, onAnswer }) {
  const [openId, setOpenId] = useState(null);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {items.map((item) => {
        const isOpen = openId === item.id;
        const answer = answers[item.id];
        const isCorrect = answer && answer === item.status;

        return (
          <div key={item.id} className="panel" style={{ padding: "14px 16px" }}>
            <button
              onClick={() => setOpenId(isOpen ? null : item.id)}
              style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                width: "100%", background: "none", border: "none", cursor: "pointer",
                padding: 0, textAlign: "left",
              }}
            >
              <span style={{ fontSize: 14, fontWeight: 500, color: "var(--ink)" }}>{item.label}</span>
              <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {answer && (
                  <span className={isCorrect ? "chip chip-sage" : "chip chip-rose"}>
                    {isCorrect ? "Matches finding" : "Recheck this"}
                  </span>
                )}
                <span style={{ fontSize: 12, color: "var(--sage)" }}>{isOpen ? "Hide" : "Examine"}</span>
              </span>
            </button>

            {isOpen && (
              <div className="enter" style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--line)" }}>
                <p style={{ margin: "0 0 12px", fontSize: 13.5, color: "var(--ink-soft)", lineHeight: 1.7 }}>
                  {item.detail}
                </p>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    className="btn btn-sm"
                    style={answer === "present" ? { borderColor: "var(--sage)", background: "var(--sage-tint)" } : {}}
                    onClick={() => onAnswer(item.id, "present")}
                  >
                    Mark present
                  </button>
                  <button
                    className="btn btn-sm"
                    style={answer === "absent" ? { borderColor: "var(--sage)", background: "var(--sage-tint)" } : {}}
                    onClick={() => onAnswer(item.id, "absent")}
                  >
                    Mark absent
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
