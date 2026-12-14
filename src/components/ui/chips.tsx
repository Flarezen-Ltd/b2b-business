"use client";

import { cn } from "@/lib/utils/cn";

/** Small single-choice filter. */
export function Chips<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            "rounded-full border px-3 py-1.5 text-xs font-medium transition-all",
            option.value === value
              ? "border-brand-1/60 bg-brand-1/12 text-brand-ink"
              : "border-line text-muted hover:border-brand-1/40 hover:text-fg",
          )}
        >
          {option.label}
          {option.count !== undefined && <span className="ml-1.5 tabular-nums opacity-70">{option.count}</span>}
        </button>
      ))}
    </div>
  );
}
