import { CASE } from "../data/caseStudy.js";

export function scoreAttempt({ askedTopicIds, gpeAnswers, diagnosisText }) {
  const { rubric } = CASE;

  const criticalMissed = rubric.criticalInquiryIds.filter((id) => !askedTopicIds.includes(id));
  const criticalAsked  = rubric.criticalInquiryIds.filter((id) => askedTopicIds.includes(id));

  const signsCorrect = [];
  const signsWrong    = [];
  [...rubric.signsToConfirmPresent, ...rubric.signsToConfirmAbsent].forEach((id) => {
    const finding = CASE.gpe.findings.find((f) => f.id === id);
    const expected = finding?.status; // 'present' | 'absent'
    const given = gpeAnswers?.[id];
    if (given && given === expected) signsCorrect.push(id);
    else signsWrong.push(id);
  });

  const dxLower = (diagnosisText || "").toLowerCase();
  const dxHits = CASE.diagnosis.acceptedKeywords.filter((kw) => dxLower.includes(kw));
  const diagnosisScore = Math.min(100, Math.round((dxHits.length / CASE.diagnosis.acceptedKeywords.length) * 100));

  const historyScore = Math.round((criticalAsked.length / rubric.criticalInquiryIds.length) * 100);
  const examScore = Math.round(
    (signsCorrect.length / (rubric.signsToConfirmPresent.length + rubric.signsToConfirmAbsent.length)) * 100
  );

  const overall = Math.round((historyScore + examScore + diagnosisScore) / 3);

  return {
    historyScore,
    examScore,
    diagnosisScore,
    overall,
    criticalMissed,
    criticalAsked,
    signsCorrect,
    signsWrong,
    dxHits,
  };
}
