"use client";

import { useEffect, useState } from "react";

const DURATION = 900;

/** Counts from the previous value to `target`, or jumps there if motion is reduced. */
export function useCountUp(target: number) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let start: number | undefined;
    let from: number | undefined;
    const step = (now: number) => {
      start ??= now;
      const t = still ? 1 : Math.min(1, (now - start) / DURATION);
      setValue((current) => {
        from ??= current;
        return Math.round(from + (target - from) * (1 - (1 - t) ** 3));
      });
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}
