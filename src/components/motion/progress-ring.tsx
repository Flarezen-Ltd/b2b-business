"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils/cn";

const RADIUS = 52;
const LENGTH = 2 * Math.PI * RADIUS;
const DURATION = 900;

/** Counts from the previous value to `target`, or jumps there if motion is reduced. */
function useCountUp(target: number) {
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

/** Circular progress with the percentage in the middle. */
export function ProgressRing({ percent, label, className }: { percent: number; label: string; className?: string }) {
  const value = useCountUp(percent);

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("relative size-32 shrink-0", className)}
    >
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
        <defs>
          <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: "var(--brand-1)" }} />
            <stop offset="1" style={{ stopColor: "var(--brand-2)" }} />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={RADIUS} fill="none" strokeWidth="10" className="stroke-surface-2" />
        <circle
          cx="60"
          cy="60"
          r={RADIUS}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          stroke="url(#ring)"
          strokeDasharray={LENGTH}
          strokeDashoffset={LENGTH * (1 - value / 100)}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center font-display text-2xl font-semibold tabular-nums">
        {value}%
      </span>
    </div>
  );
}
