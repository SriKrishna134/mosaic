/**
 * ═══════════════════════════════════════════════════════════════════
 * MediSim — App.jsx (full redesign)
 * ═══════════════════════════════════════════════════════════════════
 * All external config (Supabase URL/key, the optional OpenRouter
 * endpoint, and the SQL to create the two tables this build reads and
 * writes) lives at the top of src/lib/supabaseClient.js — one place,
 * so nobody has to hunt for a key or a schema across the codebase.
 *
 * The single case in src/data/caseStudy.js is transcribed verbatim
 * from the supplied case document. It is not generated and is not
 * altered by this file — App.jsx only sequences the encounter around it.
 * ═══════════════════════════════════════════════════════════════════
 */
import React, { useEffect, useState } from "react";
import "./styles/theme.css";

import { CASE } from "./data/caseStudy.js";
import { scoreAttempt } from "./lib/scoring.js";
import { startSession, logEvent, completeSession } from "./lib/supabaseClient.js";

import StageRail, { STAGES } from "./components/StageRail.jsx";
import VitalsBand from "./components/VitalsBand.jsx";
import IntroScreen from "./components/IntroScreen.jsx";
import HistoryChat from "./components/HistoryChat.jsx";
import GPEView from "./components/GPEView.jsx";
import HeadToToeView from "./components/HeadToToeView.jsx";
import SystemicExamView from "./components/SystemicExamView.jsx";
import InvestigationsView from "./components/InvestigationsView.jsx";
import DiagnosisView from "./components/DiagnosisView.jsx";
import DebriefView from "./components/DebriefView.jsx";

export default function App() {
  const [started, setStarted] = useState(false);
  const [stage, setStage] = useState("history");
  const [completedStages, setCompletedStages] = useState([]);
  const [sessionId, setSessionId] = useState(null);

  const [askedTopicIds, setAskedTopicIds] = useState([]);
  const [gpeAnswers, setGpeAnswers] = useState({});
  const [reviewedH2T, setReviewedH2T] = useState([]);
  const [listenedIds, setListenedIds] = useState([]);
  const [ordered, setOrdered] = useState([]);
  const [finalAnswers, setFinalAnswers] = useState(null);
  const [score, setScore] = useState(null);

  useEffect(() => {
    if (!started) return;
    startSession(null, CASE.caseCode).then((s) => s && setSessionId(s.id));
  }, [started]);

  const goToStage = (id) => setStage(id);

  const advance = (fromStage) => {
    setCompletedStages((c) => (c.includes(fromStage) ? c : [...c, fromStage]));
    logEvent(sessionId, fromStage, "stage_complete");
    const idx = STAGES.findIndex((s) => s.id === fromStage);
    const next = STAGES[idx + 1];
    if (next) setStage(next.id);
  };

  const handleTopicAsked = (id) => {
    setAskedTopicIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    logEvent(sessionId, "history", "question_asked", { topic: id });
  };

  const handleGpeAnswer = (id, val) => {
    setGpeAnswers((a) => ({ ...a, [id]: val }));
    logEvent(sessionId, "gpe", "finding_opened", { id, val });
  };

  const handleReviewH2T = (id) => {
    setReviewedH2T((r) => (r.includes(id) ? r : [...r, id]));
  };

  const handleListen = (id) => {
    setListenedIds((l) => (l.includes(id) ? l : [...l, id]));
    logEvent(sessionId, "systemic", "auscultation_listened", { id });
  };

  const handleOrder = (id) => {
    setOrdered((o) => (o.includes(id) ? o : [...o, id]));
    logEvent(sessionId, "investigations", "investigation_ordered", { id });
  };

  const handleSubmit = (answers) => {
    setFinalAnswers(answers);
    const result = scoreAttempt({
      askedTopicIds,
      gpeAnswers,
      diagnosisText: answers.diagnosis,
    });
    setScore(result);
    completeSession(sessionId, answers.diagnosis, result);
    logEvent(sessionId, "diagnosis", "diagnosis_submitted", answers);
    advance("diagnosis");
  };

  const restart = () => {
    setStarted(false);
    setStage("history");
    setCompletedStages([]);
    setAskedTopicIds([]);
    setGpeAnswers({});
    setReviewedH2T([]);
    setListenedIds([]);
    setOrdered([]);
    setFinalAnswers(null);
    setScore(null);
    setSessionId(null);
  };

  if (!started) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--paper)" }}>
        <IntroScreen onBegin={() => setStarted(true)} />
      </div>
    );
  }

  const isDebrief = completedStages.includes("diagnosis") && score;

  return (
    <div className="shell">
      <StageRail
        current={isDebrief ? "diagnosis" : stage}
        completed={completedStages}
        onSelect={goToStage}
        patientName={CASE.patient.name}
      />
      <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
        <VitalsBand />
        <div style={{ flex: 1, overflowY: "auto" }}>
          {isDebrief ? (
            <DebriefView score={score} answers={finalAnswers} onRestart={restart} />
          ) : (
            <>
              {stage === "history" && (
                <HistoryChat
                  askedTopicIds={askedTopicIds}
                  onTopicAsked={handleTopicAsked}
                  onDone={() => advance("history")}
                />
              )}
              {stage === "gpe" && (
                <GPEView answers={gpeAnswers} onAnswer={handleGpeAnswer} onDone={() => advance("gpe")} />
              )}
              {stage === "head_to_toe" && (
                <HeadToToeView reviewed={reviewedH2T} onReview={handleReviewH2T} onDone={() => advance("head_to_toe")} />
              )}
              {stage === "systemic" && (
                <SystemicExamView listenedIds={listenedIds} onListen={handleListen} onDone={() => advance("systemic")} />
              )}
              {stage === "investigations" && (
                <InvestigationsView ordered={ordered} onOrder={handleOrder} onDone={() => advance("investigations")} />
              )}
              {stage === "diagnosis" && <DiagnosisView onSubmit={handleSubmit} />}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
