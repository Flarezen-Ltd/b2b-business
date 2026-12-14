"use client";

import { useId, useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils/cn";

/** Six-box one-time-code input with paste + backspace navigation. Controlled by a string value. */
export function OtpInput({
  value,
  onChange,
  error,
  label = "Verification code",
  length = 6,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  error?: string;
  label?: string;
  length?: number;
  autoFocus?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const id = useId();
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  const set = (i: number, d: string) => {
    const next = digits.slice();
    next[i] = d;
    onChange(next.join("").slice(0, length));
  };

  const onKey = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
    if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
    if (e.key === "ArrowRight" && i < length - 1) refs.current[i + 1]?.focus();
  };

  const onPaste = (e: ClipboardEvent) => {
    const t = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (!t) return;
    e.preventDefault();
    onChange(t);
    refs.current[Math.min(t.length, length - 1)]?.focus();
  };

  return (
    <div className="space-y-1.5">
      <p id={id} className="text-[13px] font-medium">
        {label}
      </p>
      <div className="flex gap-2 sm:gap-2.5" role="group" aria-labelledby={id}>
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            value={d}
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            maxLength={length}
            autoFocus={autoFocus && i === 0}
            aria-label={`Digit ${i + 1}`}
            aria-invalid={error ? true : undefined}
            onChange={(e) => {
              const typed = e.target.value.replace(/\D/g, "");
              // SMS / e-mail autofill drops the whole code into one box.
              if (typed.length > 2) {
                onChange(typed.slice(0, length));
                refs.current[Math.min(typed.length, length) - 1]?.focus();
                return;
              }
              const v = typed.replace(d, "").slice(-1) || typed.slice(-1);
              set(i, v);
              if (v && i < length - 1) refs.current[i + 1]?.focus();
            }}
            onKeyDown={(e) => onKey(i, e)}
            onPaste={onPaste}
            onFocus={(e) => e.target.select()}
            className={cn(
              "h-12 w-full min-w-0 rounded-xl border border-line bg-surface-2/60 text-center font-mono text-lg font-semibold transition-all focus:border-brand-1 focus:outline-none focus:ring-4 focus:ring-brand-1/15",
              error && "border-danger",
            )}
          />
        ))}
      </div>
      {error && (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
