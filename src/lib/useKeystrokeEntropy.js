import { useRef, useCallback } from "react";

/**
 * Captures inter-keystroke timing (ms between keydowns) while the user
 * types into a field. This is the "listen carefully, typing is random"
 * behavioral-entropy source feeding each fragment's key derivation.
 */
export function useKeystrokeEntropy() {
  const timings = useRef([]);
  const last = useRef(null);

  const onKeyDown = useCallback(() => {
    const now = performance.now();
    if (last.current != null) timings.current.push(now - last.current);
    last.current = now;
  }, []);

  const reset = useCallback(() => {
    timings.current = [];
    last.current = null;
  }, []);

  const get = useCallback(() => [...timings.current], []);

  return { onKeyDown, reset, get };
}