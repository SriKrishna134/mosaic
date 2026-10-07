/**
 * AvatarStudio.jsx  (admin only)
 * ───────────────────────────────────────────────────────────────────
 * 1. Admin describes body artifacts  →  LLM (which already knows the case)
 *    writes ONE locked "character sheet" of the patient's body.
 * 2. Final image prompts are assembled IN CODE:
 *        locked preamble + character sheet + angle clause + locked framing
 *    Only the angle clause changes between views, so identity, scale,
 *    lighting and framing stay identical across the set.
 * 3. Admin generates the images in any tool, then uploads them here,
 *    one slot per angle. Front upload also becomes patients.patient_image_url.
 *
 * Props
 *   patient   – saved patient row (id, name, age, sex, body_artifacts?, body_description?)
 *   caseInfo  – { correct_diagnosis, case_background, findings, vitals, height_cm }
 *   supabase  – your client
 *   callLLM   – (system, user, maxTokens) => Promise<string>   (pass callOpenRouter)
 *   onClose   – close the studio
 */
import { useEffect, useMemo, useState } from "react";
import { AVATAR_ANGLES, resolveAssetUrl } from "./HeadToToeViewer.jsx";

/* ── Locked prompt blocks — edit these ONCE, they apply to every case ── */
const FRAMING =
  "FRAMING (identical in every image of the set): portrait 2:3 aspect ratio; subject centred; the entire body from the top of the head to the bare feet is fully visible; head-to-feet height is exactly 88% of the image height with equal margin above the head and below the feet; camera at chest height, perfectly level, 85mm-lens equivalent, no perspective distortion; same subject scale and position in every angle. Pure seamless white background (#FFFFFF); soft, even, diffused studio lighting from the front-left; only a faint contact shadow under the feet; identical lighting in every angle.";

const QUALITY =
  "QUALITY: ultra-photorealistic, natural skin texture with visible pores, realistic anatomy and proportions, medically accurate visible signs exactly as described, sharp DSLR-quality focus, no retouching, no stylisation.";

const NEGATIVE =
  "DO NOT ADD: text, labels, arrows, watermark, props, furniture, other people, jewellery, illustration or cartoon style, extra limbs, or any change to facial identity, body proportions, skin tone or clothing between views.";

const clothingFor = (sex, age) =>
  sex?.toLowerCase() === "male" && age >= 18
    ? "bare torso, plain grey cotton shorts, barefoot"
    : "plain sleeveless white cotton examination top and knee-length grey shorts, modest and non-revealing, barefoot";

export function buildAvatarPrompt({ sheet, angle, sex, age }) {
  return [
    `Photorealistic full-length clinical studio photograph of ONE Indian ${sex?.toLowerCase()}, ${age} years old, standing in a neutral anatomical stance (feet shoulder-width apart, arms relaxed slightly away from the body, palms facing forward, head level, calm neutral expression, eyes open), for a medical-education head-to-toe examination atlas.`,
    `SUBJECT (identical in every image of this set): ${sheet}`,
    `CLOTHING (identical in every image): ${clothingFor(sex, age)}.`,
    `CAMERA / ANGLE: ${angle.camera}`,
    FRAMING, QUALITY, NEGATIVE,
  ].join("\n\n");
}

/* Ask the LLM for the character sheet only (never the diagnosis name) */
async function generateCharacterSheet({ callLLM, patient, caseInfo, artifacts }) {
  const positives = (caseInfo?.findings || [])
    .filter(f => f.is_positive)
    .map(f => `- ${f.finding_name}: ${f.description || ""}`)
    .join("\n");

  const system =
    "You are a clinician and medical illustrator who knows exactly how Indian patients with a given disease look. Respond ONLY with valid JSON, no markdown.";

  const user = `Write the locked visual "character sheet" of this patient's BODY for an image-generation model.

Patient: ${patient.name}, ${patient.age}y ${patient.sex}, Indian. Height: ${caseInfo?.height_cm || "typical for age/sex"} cm. Weight: ${caseInfo?.vitals?.weight || "typical"} kg.
Correct diagnosis (for YOUR understanding only, never write it in the output): ${caseInfo?.correct_diagnosis || "unknown"}
Case background: ${(caseInfo?.case_background || "").slice(0, 1600)}
Externally visible positive findings:
${positives || "none listed"}
ADMIN BODY-ARTIFACT NOTES (must be reflected exactly): ${artifacts || "none – infer typical visible signs for this case"}

Rules for "character_sheet":
- ONE dense paragraph, max 170 words, in this order: build & proportions → skin tone (realistic Indian shade) → face, hair, facial hair → every externally visible sign of the illness with exact body location and severity (e.g. abdominal distension, everted umbilicus, thin limbs, pedal oedema, yellow sclerae, spider naevi) → posture.
- Only things a camera can see. No symptoms, no lab values, no diagnosis names, no clothing, no camera or lighting words.
- Medically accurate and consistent with the case.

Return: {"character_sheet": "..."}`;

  const raw = await callLLM(system, user, 700);
  const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());
  return parsed.character_sheet;
}

const measure = (file) =>
  new Promise((res) => {
    const u = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => { URL.revokeObjectURL(u); res({ w: im.naturalWidth, h: im.naturalHeight }); };
    im.onerror = () => res(null);
    im.src = u;
  });

export default function AvatarStudio({ patient, caseInfo, supabase, callLLM, onClose }) {
  const [artifacts, setArtifacts] = useState(patient.body_artifacts || caseInfo?.body_artifacts || "");
  const [sheet, setSheet]         = useState(patient.body_description || caseInfo?.body_description || "");
  const [busy, setBusy]           = useState(false);
  const [err, setErr]             = useState("");
  const [uploaded, setUploaded]   = useState({});      // angleId → asset row
  const [uploading, setUploading] = useState(null);
  const [warn, setWarn]           = useState({});
  const [copied, setCopied]       = useState("");

  const safeName = patient.name.replace(/[^a-zA-Z0-9]/g, "_").toLowerCase();
  const folder   = `patients/${patient.id}_${safeName}/head_to_toe`;

  /* Prompts are a pure function of the sheet — edit the sheet, prompts update */
  const prompts = useMemo(() => {
    if (!sheet.trim()) return {};
    const o = {};
    AVATAR_ANGLES.forEach(a => { o[a.id] = buildAvatarPrompt({ sheet, angle: a, sex: patient.sex, age: patient.age }); });
    return o;
  }, [sheet, patient.sex, patient.age]);

  /* Load anything already uploaded */
  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("patient_assets").select("*")
        .eq("patient_id", patient.id).eq("asset_type", "avatar_view");
      const m = {};
      (data || []).forEach(r => { if (r.metadata?.angle) m[r.metadata.angle] = r; });
      setUploaded(m);
    })();
  }, [patient.id]);

  const persistSheet = async (s = sheet, a = artifacts) => {
    const { error } = await supabase.from("patients")
      .update({ body_artifacts: a, body_description: s }).eq("id", patient.id);
    if (error) throw new Error(`Could not save (did you run the SQL migration?): ${error.message}`);
  };

  const handleGenerate = async () => {
    setErr(""); setBusy(true);
    try {
      const s = await generateCharacterSheet({ callLLM, patient, caseInfo, artifacts });
      setSheet(s);
      await persistSheet(s, artifacts);
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };

  const copy = async (id, text) => {
    await navigator.clipboard.writeText(text);
    setCopied(id); setTimeout(() => setCopied(""), 1400);
  };

  const handleUpload = async (angle, file) => {
    if (!file) return;
    setErr(""); setUploading(angle.id);
    try {
      const dims = await measure(file);
      const w = [];
      if (dims && Math.abs(dims.w / dims.h - 2 / 3) > 0.03) w.push(`ratio is ${(dims.w / dims.h).toFixed(2)} (expected 0.67 / 2:3)`);
      const front = uploaded.front?.metadata;
      if (dims && front?.width && angle.id !== "front" &&
          (Math.abs(dims.w - front.width) / front.width > 0.02 || Math.abs(dims.h - front.height) / front.height > 0.02))
        w.push(`size ${dims.w}×${dims.h} differs from front view ${front.width}×${front.height}`);
      setWarn(p => ({ ...p, [angle.id]: w.join(" · ") }));

      const ext  = (file.name.split(".").pop() || "png").toLowerCase();
      const path = `${folder}/${angle.id}.${ext}`;
      const { error: sErr } = await supabase.storage.from("public")
        .upload(path, file, { upsert: true, contentType: file.type || "image/png" });
      if (sErr) throw sErr;

      const old = uploaded[angle.id];
      if (old && old.storage_path !== `/${path}`)
        await supabase.storage.from("public").remove([old.storage_path.replace(/^\//, "")]);

      await supabase.from("patient_assets").delete()
        .eq("patient_id", patient.id).eq("asset_type", "avatar_view").contains("metadata", { angle: angle.id });

      const { data: row, error: iErr } = await supabase.from("patient_assets").insert({
        patient_id: patient.id, asset_type: "avatar_view",
        label: `Avatar — ${angle.label}`, storage_path: `/${path}`, sort_order: angle.degrees,
        metadata: { angle: angle.id, degrees: angle.degrees, width: dims?.w, height: dims?.h },
      }).select().single();
      if (iErr) throw iErr;
      setUploaded(p => ({ ...p, [angle.id]: row }));

      if (angle.id === "front") {
        const { data } = supabase.storage.from("public").getPublicUrl(path);
        await supabase.from("patients").update({ patient_image_url: data.publicUrl }).eq("id", patient.id);
      }
    } catch (e) { setErr(e.message); }
    finally { setUploading(null); }
  };

  const requiredDone = AVATAR_ANGLES.filter(a => a.required && uploaded[a.id]).length;
  const requiredTotal = AVATAR_ANGLES.filter(a => a.required).length;

  const label = { fontFamily: "var(--mono)", fontSize: 10, color: "var(--bone-3)", letterSpacing: "0.1em", marginBottom: 8 };
  const card  = { background: "var(--ground-3)", border: "1px solid var(--bone-5)", borderRadius: 12, padding: 18, marginBottom: 16 };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 200, overflowY: "auto", background: "var(--ground-2)" }}>
      <header style={{
        position: "sticky", top: 0, zIndex: 5, height: 52, padding: "0 24px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        background: "rgba(13,12,11,0.97)", borderBottom: "1px solid var(--bone-5)",
      }}>
        <div style={{ fontFamily: "var(--sans)", fontSize: 14, fontWeight: 600, color: "var(--bone)" }}>
          Avatar Studio — {patient.name}
          <span style={{ marginLeft: 12, fontFamily: "var(--mono)", fontSize: 10, color: "var(--bone-3)" }}>
            {requiredDone}/{requiredTotal} required views uploaded
          </span>
        </div>
        <button className="btn btn-primary btn-sm" onClick={onClose}>
          {requiredDone === requiredTotal ? "Finish" : "Close"}
        </button>
      </header>

      <div style={{ maxWidth: 900, margin: "0 auto", padding: "32px 24px 80px" }}>
        {err && (
          <div style={{ padding: "10px 14px", marginBottom: 16, borderRadius: 8, background: "var(--blood-dim)", border: "1px solid var(--blood)", color: "var(--blood)", fontSize: 12 }}>
            {err}
          </div>
        )}

        {/* ── 1. Character sheet ── */}
        <div style={card}>
          <div style={label}>1 · BODY ARTIFACTS</div>
          <p style={{ fontFamily: "var(--sans)", fontSize: 12, color: "var(--bone-3)", lineHeight: 1.7, marginBottom: 10 }}>
            Describe what the patient's body should visibly show. The model already knows the case and how an Indian
            patient with it looks — your notes are injected on top.
          </p>
          <textarea
            className="inp" rows={3} style={{ resize: "vertical" }}
            placeholder="e.g. bloated abdomen with everted navel, thin wasted arms and legs, yellow eyes, swollen ankles, greying beard"
            value={artifacts} onChange={e => setArtifacts(e.target.value)}
          />
          <button className="btn btn-primary" style={{ marginTop: 10 }} onClick={handleGenerate} disabled={busy}>
            {busy ? "Writing character sheet…" : sheet ? "Regenerate character sheet" : "Generate character sheet"}
          </button>

          {sheet && (
            <div style={{ marginTop: 18 }}>
              <div style={label}>CHARACTER SHEET — editable, locked into every prompt</div>
              <textarea
                className="inp" rows={6} style={{ resize: "vertical", lineHeight: 1.6 }}
                value={sheet} onChange={e => setSheet(e.target.value)}
                onBlur={() => persistSheet().catch(e => setErr(e.message))}
              />
            </div>
          )}
        </div>

        {/* ── 2 + 3. Prompt + upload per angle ── */}
        {sheet && (
          <>
            <div style={{ ...card, borderLeft: "3px solid var(--amber)" }}>
              <div style={label}>HOW TO KEEP ALL VIEWS IDENTICAL</div>
              <ol style={{ paddingLeft: 18, fontFamily: "var(--sans)", fontSize: 12, color: "var(--bone-2)", lineHeight: 1.85 }}>
                <li>Generate the <b>front</b> image first at 1024×1536 (2:3). Re-roll until the body is right.</li>
                <li>For every other angle, attach the front image as a <b>reference</b> (image-to-image / "same person"), paste that angle's prompt, and keep the same size and seed.</li>
                <li>Upload each below. The studio warns if the ratio or size drifts from the front view.</li>
              </ol>
            </div>

            {AVATAR_ANGLES.map(a => {
              const up = uploaded[a.id];
              const url = up ? resolveAssetUrl(supabase, up.storage_path) : null;
              return (
                <div key={a.id} style={{ ...card, display: "grid", gridTemplateColumns: "1fr 170px", gap: 18 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                      <span style={{ fontFamily: "var(--sans)", fontSize: 14, fontWeight: 600, color: "var(--bone)" }}>{a.label}</span>
                      <span className="tag">{a.degrees}°</span>
                      {!a.required && <span className="tag">optional</span>}
                      {up && <span className="tag" style={{ borderColor: "var(--vital)", color: "var(--vital)" }}>uploaded</span>}
                    </div>
                    <div className="popup-scroll" style={{
                      maxHeight: 130, overflowY: "auto", padding: 10, borderRadius: 8,
                      background: "var(--ground-4)", fontFamily: "var(--mono)", fontSize: 10.5,
                      color: "var(--bone-3)", lineHeight: 1.65, whiteSpace: "pre-wrap",
                    }}>
                      {prompts[a.id]}
                    </div>
                    <div style={{ display: "flex", gap: 8, marginTop: 10, alignItems: "center", flexWrap: "wrap" }}>
                      <button className="btn btn-sm" onClick={() => copy(a.id, prompts[a.id])}>
                        {copied === a.id ? "Copied ✓" : "Copy prompt"}
                      </button>
                      <label className="btn btn-sm btn-primary" style={{ cursor: "pointer" }}>
                        {uploading === a.id ? "Uploading…" : up ? "Replace image" : "Upload image"}
                        <input type="file" accept="image/*" hidden disabled={uploading === a.id}
                          onChange={e => { handleUpload(a, e.target.files?.[0]); e.target.value = ""; }} />
                      </label>
                      {warn[a.id] && <span style={{ fontSize: 11, color: "var(--amber)" }}>⚠ {warn[a.id]}</span>}
                    </div>
                  </div>

                  <div style={{
                    aspectRatio: "2 / 3", borderRadius: 8, overflow: "hidden", background: "#fff",
                    border: "1px dashed var(--bone-5)", display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    {url
                      ? <img src={url} alt={a.label} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      : <span style={{ fontSize: 11, color: "#999" }}>no image</span>}
                  </div>
                </div>
              );
            })}

            <button className="btn btn-sm" onClick={() => copy("all", AVATAR_ANGLES.map(a => `### ${a.label}\n${prompts[a.id]}`).join("\n\n"))}>
              {copied === "all" ? "Copied ✓" : "Copy all prompts"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}