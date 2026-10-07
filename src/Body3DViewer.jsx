/**
 * HumanAtlasEmbed.jsx
 * ─────────────────────────────────────────────────────────────────────
 * Embeds a self-hosted build of ashemag/human-atlas (MIT code, BodyParts3D
 * 4.0 data under CC BY 4.0) inside your Head-to-Toe panel, and bridges its
 * selection events back into MediSim's existing onRegionClick({ id })
 * contract — same ids as Body3DViewer: head, eyes, oral, neck, chest,
 * hands_l, hands_r, abdomen, legs_l, legs_r.
 *
 * ── One-time setup ──────────────────────────────────────────────────
 * 1. Clone https://github.com/ashemag/human-atlas
 * 2. npm ci && npm run build   → static site lands in dist/
 * 3. Copy dist/ into your project, e.g. public/anatomy/
 * 4. Patch the atlas's own selection handler to broadcast out of the
 *    iframe. Wherever it currently reacts to a structure being clicked
 *    (its selection state — likely in hooks/ or lib/), add:
 *
 *      window.parent.postMessage(
 *        { source: "human-atlas", type: "select", name: structure.name, id: structure.id },
 *        "*"
 *      );
 *
 *    This is a small, surgical edit to their real source — best done
 *    with an agentic coding tool that has the cloned repo open (Claude
 *    Code, etc.), since it can find the exact selection callback rather
 *    than guessing at file paths. Everything downstream of that one
 *    postMessage call is handled by this component.
 * 5. Keep their CC BY 4.0 attribution (public/ATTRIBUTION.md) visible
 *    somewhere in your UI — that's the data license, separate from the
 *    app code's MIT license.
 *
 * ── Usage ────────────────────────────────────────────────────────────
 *   <HumanAtlasEmbed
 *     src="/anatomy/index.html"
 *     onRegionClick={handlePartClick}   // same prop shape as Body3DViewer
 *     height={560}
 *   />
 * ─────────────────────────────────────────────────────────────────────
 */

import { useEffect, useRef, useState } from "react";

/* Buckets one of the atlas's 3,432 named concepts into MediSim's 10
   region ids. Keyword-matched, ordered most-specific-first so e.g.
   "left femur" resolves to legs_l before the generic "leg" fallback. */
function conceptToRegion(name = "") {
  const n = name.toLowerCase();
  const isLeft = /\bleft\b/.test(n);
  const isRight = /\bright\b/.test(n);

  const rules = [
    { test: /eye|sclera|conjunctiva|cornea|iris|pupil/, id: "eyes" },
    { test: /tongue|oral|mouth|lip|palate|gum|tooth|teeth/, id: "oral" },
    { test: /neck|cervical|larynx|thyroid gland|trachea(?!.*bronch)/, id: "neck" },
    { test: /cran|skull|brain|face|facial|scalp|forehead|nose|nasal|ear(?!ly)/, id: "head" },
    { test: /humerus|radius|ulna|forearm|upper arm|shoulder|deltoid|biceps|triceps|hand|wrist|finger|thumb|carpal|metacarpal/, id: "hand" },
    { test: /femur|tibia|fibula|thigh|calf|knee|ankle|foot|toe|tarsal|metatarsal|patella|hamstring|quadriceps|gastrocnemius/, id: "leg" },
    { test: /heart|lung|thora|rib|sternum|pector|pulmonary|bronch|esophagus|breast|mammary/, id: "chest" },
    { test: /liver|stomach|intestine|colon|kidney|spleen|pancreas|gallbladder|bladder|abdom|peritoneum|renal|hepatic|umbilic|pelvis|pelvic|uterus|ovary|prostate/, id: "abdomen" },
  ];

  for (const rule of rules) {
    if (rule.test.test(n)) {
      if (rule.id === "hand") return isLeft ? "hands_l" : isRight ? "hands_r" : "hands_l";
      if (rule.id === "leg") return isLeft ? "legs_l" : isRight ? "legs_r" : "legs_l";
      return rule.id;
    }
  }
  return null; // no confident match — caller decides whether to ignore or show a generic panel
}

export default function HumanAtlasEmbed({ src, onRegionClick, height = 560 }) {
  const iframeRef = useRef(null);
  const [lastConcept, setLastConcept] = useState(null);

  useEffect(() => {
    const handler = (event) => {
      const data = event.data;
      if (!data || data.source !== "human-atlas" || data.type !== "select") return;

      setLastConcept(data.name);
      const regionId = conceptToRegion(data.name);
      if (regionId && onRegionClick) {
        onRegionClick({ id: regionId, concept: data.name, sourceConceptId: data.id });
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [onRegionClick]);

  return (
    <div>
      <div style={{
        width: "100%", height, borderRadius: 12, overflow: "hidden",
        border: "1px solid var(--border2)", background: "#0d0c0b",
      }}>
        <iframe
          ref={iframeRef}
          src={src}
          title="Human Atlas — anatomy explorer"
          style={{ width: "100%", height: "100%", border: "none" }}
          allow="fullscreen"
        />
      </div>
      <div style={{
        marginTop: 10, fontFamily: "var(--mono)", fontSize: 9,
        color: "var(--text3)", textAlign: "center", letterSpacing: "0.08em",
      }}>
        {lastConcept
          ? `Last selected: ${lastConcept}`
          : "Orbit and click a structure — powered by Human Atlas / BodyParts3D 4.0 (CC BY 4.0)"}
      </div>
    </div>
  );
}