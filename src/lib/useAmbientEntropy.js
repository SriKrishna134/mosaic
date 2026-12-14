import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Silently collects behavioural entropy from the whole page while the
 * visitor uses it: pointer positions + timestamps, and inter-keystroke
 * timings. mosaicEngine drains a fresh slice for each of the 4 fragments,
 * so every fragment is mixed with different human-generated noise.
 *
 * (Demo-grade: the real security margin is crypto.getRandomValues; this
 *  is the "flavour" layer that makes each fragment session-unique.)
 */
export function useAmbientEntropy() {
  const pts = useRef([]);
  const keys = useRef([]);
  const lastKey = useRef(null);
  const lastMove = useRef(0);
  const n = useRef(0);
  const [count, setCount] = useState(0);

  useEffect(() => {
    const move = (e) => {
      const t = performance.now();
      if (t - lastMove.current < 16) return;
      lastMove.current = t;
      pts.current.push(`${e.clientX},${e.clientY},${t.toFixed(3)}`);
      if (pts.current.length > 2000) pts.current.shift();
      if (++n.current % 10 === 0) setCount(pts.current.length + keys.current.length);
    };
    const key = () => {
      const t = performance.now();
      if (lastKey.current != null) keys.current.push(t - lastKey.current);
      lastKey.current = t;
    };
    window.addEventListener("mousemove", move, { passive: true });
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("keydown", key);
    };
  }, []);

  /** Drain everything gathered since the last call. */
  const take = useCallback(() => {
    const out = { text: pts.current.join(";"), timings: [...keys.current] };
    pts.current = [];
    keys.current = [];
    lastKey.current = null;
    setCount(0);
    return out;
  }, []);

  return { take, count };
}