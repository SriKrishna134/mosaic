/**
 * ═══════════════════════════════════════════════════════════════════
 * CASE STUDY — Rameshwar Patil
 * COPD Exacerbation with Cor Pulmonale
 *
 * This file is a direct, unaltered transcription of the case document
 * supplied by the client. Nothing here is AI-generated: every value,
 * finding, and quote below traces back to that document. Do not run
 * this through a generator — if a second case is added later, write it
 * by hand in the same shape as CASE below.
 * ═══════════════════════════════════════════════════════════════════
 */

export const CASE = {
  caseCode: "RESP_COPD_001",
  patient: {
    name: "Rameshwar Patil",
    age: 62,
    sex: "Male",
    occupation: "Retired textile mill worker / agricultural laborer",
    socioeconomic: "Modified Kuppuswamy Class IV (Lower-middle)",
  },

  chiefComplaints: [
    "Worsening breathlessness on exertion for 5 days.",
    "Increased cough with copious yellowish-green sputum for 4 days.",
    "Swelling of both lower limbs for 2 weeks.",
  ],

  /* First line spoken when the encounter opens */
  openingLine:
    "Doctor, I'm finding it very hard to breathe now, even with small work. My cough has gotten worse and there's a lot more phlegm, yellowish-green in colour. My legs have also been swelling for the last two weeks.",

  /* ── History — core narrative, in the patient's own words ─────────
     These are given generously once a student asks about the topic
     at all (they don't need the exact keyword the gated table uses). */
  core: [
    {
      id: "dyspnea",
      label: "Breathlessness",
      keywords: ["breath", "breathless", "dyspnea", "dyspnoea", "walk", "climb", "stair", "activity", "worse", "exertion", "tired"],
      reply:
        "It's been getting worse slowly for about six years — I used to just walk a bit slower than others my age. But these last five days it's become much worse. Now I get breathless even changing my clothes, or just sitting quietly. It's a little easier if I lean forward and sit up.",
      note: "Baseline mMRC Grade 2 → acute worsening to mMRC Grade 4. Aggravated by cold air and exertion, partially relieved sitting forward.",
    },
    {
      id: "cough_sputum",
      label: "Cough & sputum",
      keywords: ["cough", "sputum", "phlegm", "mucus"],
      reply:
        "I've had a morning cough for eight years or so, that part is normal for me. But for four days now I'm coughing up a lot more — much more than before — and it's turned yellowish-green. Before it was just white and watery.",
      note: "Chronic morning cough 8+ years; last 4 days — sputum volume doubled and changed mucoid/white → thick yellowish-green. Anthonisen Type I exacerbation (↑dyspnea + ↑volume + ↑purulence).",
    },
    {
      id: "orthopnea_pnd",
      label: "Orthopnea / PND",
      keywords: ["lying down", "flat", "pillow", "night", "wake up breathless", "orthopnea", "orthopnoea", "paroxysmal"],
      reply:
        "No doctor, I don't wake up suddenly gasping at night. I do sleep with two pillows, but that's just more comfortable for me, not because I can't breathe lying flat.",
      note: "Denies PND — argues against acute left ventricular failure. Two-pillow habit is for mechanical ease, not orthopnea.",
    },
    {
      id: "edema",
      label: "Leg swelling",
      keywords: ["swelling", "edema", "oedema", "leg", "ankle", "feet", "foot"],
      reply:
        "Both my legs have been swelling slowly over the last two weeks. It's worse by the evening, and gets a little better by morning after I rest.",
      note: "Gradual, progressive over 2 weeks, worse toward evening — bilateral pedal edema.",
    },
  ],

  /* ── History — gated information, revealed only on direct probe ──
     `critical: true` marks the four items scored in section 9A. */
  gated: [
    {
      id: "smoking_history",
      label: "Smoking history",
      critical: true,
      keywords: ["smok", "bidi", "beedi", "cigarette", "tobacco"],
      reply: "I've smoked one bundle — twenty bidis — every day since I was twenty years old.",
      note: "≈ 42 pack-years (bidi-years). Major risk factor.",
    },
    {
      id: "occupational_exposure",
      label: "Occupational / biomass exposure",
      critical: false,
      keywords: ["work", "occupation", "job", "mill", "dust", "chulha", "wood", "smoke at home", "cook", "fuel", "biomass"],
      reply: "I worked in the spinning mill card room for fifteen years. At home we still cook on a chulha, burning dried wood and cow dung.",
      note: "Cotton dust (byssinosis / COPD overlap) plus biomass smoke exposure.",
    },
    {
      id: "co2_retention",
      label: "Morning headache / drowsiness",
      critical: true,
      keywords: ["headache", "morning", "drowsy", "sleepy", "confus", "sluggish", "concentrat"],
      reply: "I do wake up with a throbbing pain in the front of my head most mornings, and I feel sluggish and dull for a lot of the day.",
      note: "Suggests nocturnal CO₂ retention (hypercapnia).",
    },
    {
      id: "functional_status",
      label: "Baseline functional status",
      critical: true,
      keywords: ["before this", "normally", "baseline", "how far", "usually", "day to day", "daily activities", "used to be able"],
      reply: "Before these five days, I could still manage my daily chores, just slower than other men my age — I'd get short of breath walking uphill or hurrying. Now I can't even dress myself without stopping to catch my breath.",
      note: "Confirms mMRC Grade 2 baseline → Grade 4 now. One of the four scored critical inquiries.",
    },
    {
      id: "past_exacerbations",
      label: "Past exacerbations / admissions",
      critical: false,
      keywords: ["admit", "hospital", "before", "previous", "earlier", "past"],
      reply: "I've been admitted twice in the last year — they gave me saline nebulisation and oxygen both times.",
      note: "Frequent exacerbator phenotype (GOLD Group E).",
    },
    {
      id: "medications",
      label: "Current medications & adherence",
      critical: false,
      keywords: ["medicine", "medication", "inhaler", "treatment", "drug", "rotacap", "taking anything"],
      reply: "They gave me an inhaler — rotacaps — about two years ago, but I stopped after a few months. It was expensive, and I was feeling better, so I thought I didn't need it anymore.",
      note: "Inadequate maintenance therapy; poor inhaler compliance.",
    },
    {
      id: "chest_pain_hemoptysis",
      label: "Chest pain / hemoptysis",
      critical: false,
      keywords: ["chest pain", "blood", "hemoptysis", "haemoptysis", "pain in your chest"],
      reply: "No chest pain, and no blood in the phlegm.",
      note: "Lowers likelihood of PE, ACS, or bronchogenic carcinoma.",
    },
  ],

  /* ── General Physical Examination ──────────────────────────────── */
  gpe: {
    decubitus: {
      label: "General decubitus",
      finding: "Sitting upright, leaning forward, bracing hands on knees (tripod position), breathing through pursed lips.",
    },
    vitals: {
      pr: { label: "Pulse rate", value: "104 bpm", note: "Tachycardia, regular, bounding volume." },
      bp: { label: "Blood pressure", value: "138/86 mmHg" },
      rr: { label: "Respiratory rate", value: "28 /min", note: "Shallow, tachypneic, prolonged expiration." },
      spo2: { label: "SpO₂", value: "84%", note: "Room air.", abnormal: true },
      temp: { label: "Temperature", value: "99.4 °F", note: "Low-grade fever." },
    },
    findings: [
      { id: "cyanosis",  label: "Cyanosis",             status: "present", detail: "Central cyanosis visible on the undersurface of the tongue, buccal mucosa, and inner lips (hypoxemia, deoxygenated Hb > 5 g/dL)." },
      { id: "pallor",    label: "Pallor",                status: "absent",  detail: "Palpebral conjunctiva pink; may exhibit plethora from secondary polycythemia." },
      { id: "clubbing",  label: "Clubbing",              status: "absent",  detail: "Nail beds normal. Uncomplicated COPD does not cause clubbing — its presence would suggest bronchiectasis or bronchogenic carcinoma.", trap: true },
      { id: "staining",  label: "Tar / nicotine staining", status: "present", detail: "Yellow-brown staining on the distal phalanges of the right index and middle fingers." },
      { id: "asterixis", label: "Asterixis / flapping tremor", status: "present", detail: "Coarse, irregular flapping tremor on wrist dorsiflexion with fingers splayed (CO₂ retention)." },
      { id: "jvp",       label: "Jugular venous pulse",  status: "present", detail: "Elevated 5 cm above the sternal angle with prominent a and v waves (cor pulmonale, right ventricular failure)." },
      { id: "edema",     label: "Pedal edema",           status: "present", detail: "Bilateral, symmetrical, pitting edema up to mid-shin level." },
    ],
  },

  /* ── Head-to-toe inspection (3D avatar module renders these) ────── */
  headToToe: [
    { id: "barrel_chest", label: "Thoracic cage shape — barrel chest", detail: "AP diameter increased relative to transverse diameter (approaches 1:1; normal ≈ 5:7). Dorsal kyphosis, prominent sternal angle of Louis, horizontal ribs, widened intercostal spaces." },
    { id: "accessory_muscles", label: "Accessory muscle activation", detail: "Prominent contraction of sternocleidomastoid, scalene, and trapezius muscles during resting inspiration." },
    { id: "pursed_lip", label: "Pursed-lip breathing", detail: "Exhalation against partially closed lips, creating intrinsic auto-PEEP to prevent early dynamic airway collapse." },
    { id: "tracheal_descent", label: "Tracheal descent (Campbell's sign)", detail: "Downward displacement of the thyroid cartilage on inspiration — under 3 cm / two finger-breadths between cricoid and suprasternal notch at end-expiration, due to hyperinflation." },
    { id: "hoovers_sign", label: "Hoover's sign", detail: "Paradoxical inward movement of the lower lateral rib cage during inspiration, from a flattened diaphragm pulling the ribs centrally." },
    { id: "pulsatile_liver", label: "Pulsatile liver", detail: "Smooth, tender, palpable liver edge 3 cm below the right costal margin — congestive hepatomegaly from right ventricular failure." },
  ],

  /* ── Systemic examination ──────────────────────────────────────── */
  systemic: {
    respiratory: {
      inspection: [
        "Thoracic configuration: symmetric, barrel-shaped chest.",
        "Respiratory pattern: thoraco-abdominal, prolonged expiratory phase (I:E altered from 1:2 to 1:3–1:4).",
        "Intercostal indrawing: supraclavicular and subcostal, on inspiration.",
      ],
      palpation: [
        "Trachea: central, no deviation.",
        "Apex beat: not palpable in the normal 5th intercostal space, mid-clavicular line — obscured by hyperinflation; palpable instead in the epigastrium (subxiphoid pulsation from RV hypertrophy).",
        "Chest expansion: bilaterally symmetrical but markedly reduced (< 2.5 cm; normal ≥ 5 cm).",
        "Tactile vocal fremitus: uniformly decreased over all lung zones.",
      ],
      percussion: [
        "Percussion note: bilateral hyper-resonant, apex to base.",
        "Hepatic dullness: upper border pushed down to the 7th–8th intercostal space (normal: 5th right ICS, mid-clavicular).",
        "Cardiac dullness: completely obliterated.",
      ],
      auscultation: {
        summary: "Markedly reduced ('distant') vesicular breath sounds globally, with a prolonged expiratory phase.",
        added: [
          "Polyphonic expiratory wheezes (rhonchi) — audible throughout both lung fields, loudest mid and lower zones on expiration.",
          "Coarse crackles — bilateral bases, alter or clear temporarily with vigorous coughing (secretions in larger airways).",
          "Vocal resonance: uniformly reduced bilaterally.",
        ],
        hotspots: [
          { id: "r_aortic",      area: "Chest — Aortic area (2nd R ICS)",   sound: "murmur",   text: "Muffled S1/S2 with a faint, high-pitched expiratory wheeze." },
          { id: "l_pulmonic",    area: "Chest — Pulmonic area (2nd L ICS)", sound: "loud_p2",  text: "Accentuated, loud P2 component of the second heart sound." },
          { id: "l_tricuspid",   area: "Chest — Tricuspid area (4th L ICS)",sound: "murmur",   text: "Soft pansystolic murmur (Carvallo's sign positive) with a loud right-sided S4." },
          { id: "l_mitral",      area: "Chest — Mitral area (5th L ICS)",   sound: "distant",  text: "Distant S1/S2 heart sounds." },
          { id: "r_mid_zone",    area: "Chest — Right mid-zone",            sound: "wheeze",   text: "Diminished vesicular sound with expiratory polyphonic wheeze." },
          { id: "l_mid_zone",    area: "Chest — Left mid-zone",             sound: "wheeze",   text: "Diminished vesicular sound with expiratory polyphonic wheeze." },
          { id: "back_apices",   area: "Back — Bilateral apices",          sound: "distant",  text: "Vesicular sound with prolonged expiration (I:E ≈ 1:3)." },
          { id: "back_mid",      area: "Back — Bilateral mid-zones",       sound: "wheeze",   text: "Polyphonic high- and low-pitched wheezing." },
          { id: "back_bases",    area: "Back — Bilateral bases",           sound: "crackle",  text: "Low-frequency coarse crackles, clearing after cough." },
        ],
      },
    },
    cardiovascular: {
      inspection: [
        "Left parasternal heave (3rd/4th left intercostal space) — right ventricular hypertrophy.",
        "Epigastric (subxiphoid) pulsation.",
      ],
      auscultation: {
        summary: "S1 and S2 muffled across the precordium, damped by the hyperinflated lung cushion.",
        added: [
          "Pulmonary area (2nd left ICS): loud, palpable P2 — P2 louder than A2, indicating pulmonary hypertension.",
          "Tricuspid area (4th left parasternal): pansystolic murmur, blowing, radiating to the sternum, louder on inspiration (Carvallo's sign).",
          "Right-sided S3/S4 gallop at the lower left sternal edge.",
        ],
      },
    },
  },

  /* ── Investigations ─────────────────────────────────────────────── */
  investigations: [
    {
      id: "abg", label: "Arterial Blood Gas (ABG)",
      result: "pH 7.31 · PaCO₂ 58 mmHg · PaO₂ 52 mmHg · HCO₃⁻ 30 mEq/L · SaO₂ 84%",
      interpretation: "Partially compensated Type II respiratory failure with acute-on-chronic respiratory acidosis.",
    },
    {
      id: "cxr", label: "Chest X-ray (PA view)",
      result: "Tubular heart, flattened diaphragms (> 10 posterior ribs visible), widened intercostal spaces, increased retrosternal airspace on the lateral view, pruning of peripheral vasculature.",
      interpretation: "Severe hyperinflation with emphysematous change and pulmonary arterial hypertension.",
    },
    {
      id: "ecg", label: "ECG",
      result: "Right axis deviation (> +90°), P-pulmonale (peaked P wave > 2.5 mm in lead II), dominant R wave in V1, inverted T waves V1–V3.",
      interpretation: "Right atrial enlargement and right ventricular hypertrophy — cor pulmonale.",
    },
    {
      id: "cbc", label: "Complete Blood Count",
      result: "Hb 17.8 g/dL · Hematocrit 54% · TLC 13,500/µL with 82% neutrophils.",
      interpretation: "Secondary polycythemia from chronic hypoxemia, plus neutrophilic leukocytosis from an infective trigger.",
    },
    {
      id: "spirometry", label: "Spirometry (post-stabilization)",
      result: "FEV₁/FVC < 0.70 (0.48); post-bronchodilator FEV₁ < 30% predicted.",
      interpretation: "Severe airflow limitation — GOLD Stage 4 / Very Severe.",
    },
  ],

  diagnosis: {
    correct:
      "Acute infective exacerbation of Chronic Obstructive Pulmonary Disease (GOLD Stage 4, Group E), complicated by Type II Respiratory Failure and Cor Pulmonale with decompensated Right Heart Failure, secondary to heavy bidi smoking and occupational dust exposure.",
    acceptedKeywords: ["copd", "chronic obstructive", "cor pulmonale", "type ii respiratory failure", "right heart failure"],
    management: {
      oxygen: "Controlled oxygen via Venturi mask (24–28%), targeting SpO₂ 88–92% — avoids abolishing hypoxic drive and worsening V/Q mismatch.",
      pharmacotherapy: [
        "Inhaled SABA (salbutamol) + SAMA (ipratropium) nebulisation.",
        "Systemic corticosteroids — oral prednisolone 40 mg/day for 5 days, or IV hydrocortisone.",
        "Empirical antibiotics covering S. pneumoniae, H. influenzae, M. catarrhalis (e.g. amoxicillin-clavulanate, or a macrolide / respiratory fluoroquinolone).",
      ],
      escalation: "Non-invasive ventilation (NIV / BiPAP) indicated for pH < 7.35 with persistent hypercapnia despite initial medical therapy.",
    },
  },

  /* ── Scoring rubric (section 9) ─────────────────────────────────── */
  rubric: {
    criticalInquiryIds: ["smoking_history", "co2_retention", "functional_status"],
    // note: sputum purulence is folded into `cough_sputum`, which is asked
    // as part of the core history in nearly every attempt — tracked, not penalised twice.
    signsToConfirmPresent: ["cyanosis", "staining", "asterixis", "jvp", "edema"],
    signsToConfirmAbsent: ["pallor", "clubbing"],
  },
};
