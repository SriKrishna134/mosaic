import React from "react";

/**
 * ─────────────────────────────────────────────────────────────────────
 * INTEGRATION POINT — 3D avatar
 * ─────────────────────────────────────────────────────────────────────
 * This component is intentionally a static placeholder. When the
 * hyper-realistic avatar is ready, replace its contents with a
 * react-three-fiber <Canvas>, e.g.:
 *
 *   import { Canvas } from "@react-three/fiber";
 *   import { OrbitControls, useGLTF } from "@react-three/drei";
 *
 *   function PatientMesh() {
 *     const { scene } = useGLTF("/models/patient-base.glb");
 *     return <primitive object={scene} />;
 *   }
 *
 *   export default function Avatar3DPlaceholder({ highlightId, onSelect }) {
 *     return (
 *       <Canvas camera={{ position: [0, 1.5, 3] }}>
 *         <ambientLight intensity={0.7} />
 *         <directionalLight position={[2, 4, 2]} />
 *         <PatientMesh />
 *         <OrbitControls enablePan={false} />
 *       </Canvas>
 *     );
 *   }
 *
 * `highlightId` should drive a morph-target / material highlight on the
 * mesh region matching the currently-open finding in HeadToToeView, and
 * `onSelect(id)` should fire from a raycast hit on a tagged mesh part,
 * mirroring the click handlers already wired up on the 2D list.
 * ─────────────────────────────────────────────────────────────────────
 */
export default function Avatar3DPlaceholder({ highlightLabel }) {
  return (
    <div
      style={{
        position: "sticky", top: 20,
        aspectRatio: "3 / 4",
        borderRadius: "var(--radius-m)",
        border: "1px dashed var(--line-strong)",
        background:
          "repeating-linear-gradient(135deg, var(--surface-2), var(--surface-2) 10px, var(--surface) 10px, var(--surface) 20px)",
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        gap: 10, padding: 24, textAlign: "center",
      }}
    >
      <svg width="52" height="72" viewBox="0 0 52 72" fill="none">
        <ellipse cx="26" cy="14" rx="12" ry="13" stroke="var(--ink-faint)" strokeWidth="1.4" />
        <path d="M12 40 Q10 34 16 32 H36 Q42 34 40 40 L38 66 H14Z" stroke="var(--ink-faint)" strokeWidth="1.4" />
      </svg>
      <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--ink-soft)" }}>3D avatar goes here</div>
      <div style={{ fontSize: 11.5, color: "var(--ink-faint)", lineHeight: 1.6, maxWidth: 190 }}>
        Reserved for the react-three-fiber patient model. Selecting a finding on the left
        will highlight{highlightLabel ? `: “${highlightLabel}”` : " the matching region here"}.
      </div>
    </div>
  );
}
