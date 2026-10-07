import React from "react";
import { CASE } from "../data/caseStudy.js";

export default function VitalsBand() {
  const v = CASE.gpe.vitals;
  const items = [
    { k: "HR",   val: v.pr.value },
    { k: "BP",   val: v.bp.value },
    { k: "RR",   val: v.rr.value },
    { k: "SpO₂", val: v.spo2.value, abnormal: v.spo2.abnormal },
    { k: "Temp", val: v.temp.value },
  ];

  return (
    <div
      style={{
        display: "flex", alignItems: "center", gap: 22,
        padding: "12px 28px", borderBottom: "1px solid var(--line)",
        background: "var(--surface)", flexWrap: "wrap",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column" }}>
        <span style={{ fontSize: 14.5, fontWeight: 600 }}>
          {CASE.patient.name}
        </span>
        <span style={{ fontSize: 12, color: "var(--ink-faint)" }}>
          {CASE.patient.age}, {CASE.patient.sex} · {CASE.patient.occupation}
        </span>
      </div>
      <div style={{ display: "flex", gap: 20, marginLeft: "auto", flexWrap: "wrap" }}>
        {items.map((it) => (
          <div key={it.k} style={{ display: "flex", alignItems: "baseline", gap: 5 }}>
            <span style={{ fontSize: 11, color: "var(--ink-faint)" }}>{it.k}</span>
            <span
              style={{
                fontSize: 13.5, fontWeight: 600,
                color: it.abnormal ? "var(--rose)" : "var(--ink)",
              }}
            >
              {it.val}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
