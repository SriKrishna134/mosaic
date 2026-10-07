import React, { useEffect, useRef, useState } from "react";
import { CASE } from "../data/caseStudy.js";

const ALL_TOPICS = [...CASE.core, ...CASE.gated];

function matchTopic(text) {
  const lower = text.toLowerCase();
  let best = null;
  let bestHits = 0;
  for (const topic of ALL_TOPICS) {
    const hits = topic.keywords.filter((kw) => lower.includes(kw)).length;
    if (hits > bestHits) { bestHits = hits; best = topic; }
  }
  return bestHits > 0 ? best : null;
}

const FALLBACK_REPLIES = [
  "Can you ask that a little differently, doctor? I'm not sure what you mean.",
  "I don't really understand what you're asking.",
  "Sorry doctor, could you repeat that?",
];

export default function HistoryChat({ askedTopicIds, onTopicAsked, onDone }) {
  const [messages, setMessages] = useState([
    { role: "patient", text: CASE.openingLine },
  ]);
  const [input, setInput] = useState("");
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = () => {
    const text = input.trim();
    if (!text) return;
    setInput("");
    const topic = matchTopic(text);
    setMessages((m) => [...m, { role: "student", text }]);

    setTimeout(() => {
      if (topic) {
        onTopicAsked(topic.id);
        setMessages((m) => [...m, { role: "patient", text: topic.reply, noteFor: topic.id }]);
      } else {
        const line = FALLBACK_REPLIES[Math.floor(Math.random() * FALLBACK_REPLIES.length)];
        setMessages((m) => [...m, { role: "patient", text: line }]);
      }
    }, 320);
  };

  const suggestionChips = ALL_TOPICS.filter((t) => !askedTopicIds.includes(t.id)).slice(0, 4);

  return (
    <div style={{ maxWidth: 780, margin: "0 auto", padding: "36px 28px 28px" }} className="enter">
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 4 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: "-0.01em" }}>History</h2>
        <span style={{ fontSize: 12.5, color: "var(--ink-faint)" }}>
          {askedTopicIds.length} of {ALL_TOPICS.length} topics covered
        </span>
      </div>
      <p style={{ fontSize: 13, color: "var(--ink-soft)", marginTop: 4, marginBottom: 20 }}>
        Ask the patient about his complaints in your own words. Some detail is only offered if you ask about it directly.
      </p>

      <div className="card" style={{ padding: "20px 22px", minHeight: 340, display: "flex", flexDirection: "column", gap: 14, marginBottom: 14 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ display: "flex", justifyContent: m.role === "patient" ? "flex-start" : "flex-end" }}>
            <div
              style={{
                maxWidth: "72%",
                padding: "10px 14px",
                borderRadius: m.role === "patient" ? "4px 14px 14px 14px" : "14px 4px 14px 14px",
                background: m.role === "patient" ? "var(--surface-2)" : "var(--sage)",
                color: m.role === "patient" ? "var(--ink)" : "#fff",
              }}
            >
              {m.role === "patient" && (
                <div style={{ fontSize: 10.5, color: "var(--ink-faint)", marginBottom: 3 }}>
                  {CASE.patient.name}
                </div>
              )}
              <div
                style={{
                  fontFamily: m.role === "patient" ? "var(--font-voice)" : "var(--font-ui)",
                  fontStyle: m.role === "patient" ? "italic" : "normal",
                  fontSize: 14, lineHeight: 1.6,
                }}
              >
                {m.text}
              </div>
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {suggestionChips.length > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
          <span style={{ fontSize: 11.5, color: "var(--ink-faint)", alignSelf: "center" }}>Haven't asked about:</span>
          {suggestionChips.map((t) => (
            <span key={t.id} className="chip">{t.label}</span>
          ))}
        </div>
      )}

      <div style={{ display: "flex", gap: 10 }}>
        <input
          className="field"
          placeholder="Ask a question…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
        />
        <button className="btn btn-primary" onClick={send}>Ask</button>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 24 }}>
        <button className="btn btn-primary" onClick={onDone}>
          Move to general examination →
        </button>
      </div>
    </div>
  );
}
