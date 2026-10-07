import React from "react";

export const STAGES = [
  { id: "history",        label: "History" },
  { id: "gpe",             label: "General exam" },
  { id: "head_to_toe",     label: "Head-to-toe" },
  { id: "systemic",        label: "Systemic exam" },
  { id: "investigations",  label: "Investigations" },
  { id: "diagnosis",       label: "Diagnosis" },
];

export default function StageRail({ current, completed, onSelect, patientName }) {
  const currentIdx = STAGES.findIndex((s) => s.id === current);

  return (
    <aside
      style={{
        borderRight: "1px solid var(--line)",
        background: "var(--surface)",
        padding: "28px 20px",
        display: "flex",
        flexDirection: "column",
        gap: 28,
      }}
    >
      <div>
        <div style={{ fontFamily: "var(--font-ui)", fontWeight: 700, fontSize: 15, letterSpacing: "-0.01em" }}>
          MediSim
        </div>
        <div style={{ fontSize: 11.5, color: "var(--ink-faint)", marginTop: 2 }}>Clinical case walkthrough</div>
      </div>

      <nav style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {STAGES.map((s, i) => {
          const isDone = completed.includes(s.id);
          const isCurrent = s.id === current;
          const reachable = isDone || isCurrent || i === currentIdx + 1 || i <= currentIdx;
          return (
            <button
              key={s.id}
              onClick={() => reachable && onSelect(s.id)}
              disabled={!reachable}
              style={{
                display: "flex", alignItems: "center", gap: 12,
                padding: "10px 10px", border: "none", background: "transparent",
                borderLeft: `2px solid ${isCurrent ? "var(--sage)" : "transparent"}`,
                cursor: reachable ? "pointer" : "default",
                textAlign: "left", borderRadius: 6,
                opacity: reachable ? 1 : 0.4,
              }}
            >
              <span
                style={{
                  width: 20, height: 20, borderRadius: "50%", flexShrink: 0,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 10.5, fontWeight: 600,
                  background: isDone ? "var(--sage)" : isCurrent ? "var(--sage-tint)" : "var(--surface-2)",
                  color: isDone ? "#fff" : isCurrent ? "var(--sage-strong)" : "var(--ink-faint)",
                  border: isCurrent && !isDone ? "1px solid var(--sage)" : "none",
                }}
              >
                {isDone ? "✓" : i + 1}
              </span>
              <span
                style={{
                  fontSize: 13.5,
                  color: isCurrent ? "var(--ink)" : "var(--ink-soft)",
                  fontWeight: isCurrent ? 600 : 400,
                }}
              >
                {s.label}
              </span>
            </button>
          );
        })}
      </nav>

      <div style={{ marginTop: "auto", paddingTop: 16, borderTop: "1px solid var(--line)" }}>
        <div style={{ fontSize: 11, color: "var(--ink-faint)", marginBottom: 4 }}>Patient</div>
        <div style={{ fontSize: 13, fontWeight: 500 }}>{patientName}</div>
      </div>
    </aside>
  );
}
