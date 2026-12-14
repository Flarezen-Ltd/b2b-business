"use client";

import type { KeyboardEvent } from "react";
import { cn } from "@/lib/utils/cn";

export interface TabItem<T extends string> {
  value: T;
  label: string;
  count?: number;
  /** Draws attention to the count: something is waiting for the user. */
  alert?: boolean;
}

/** Tab list following the ARIA pattern: one tab stop, arrow keys move between tabs. */
export function Tabs<T extends string>({
  id,
  label,
  items,
  value,
  onChange,
}: {
  id: string;
  label: string;
  items: readonly TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = items[(items.findIndex((t) => t.value === value) + step + items.length) % items.length].value;
    onChange(next);
    e.currentTarget.querySelector<HTMLElement>(`[data-tab="${next}"]`)?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className="flex flex-wrap gap-1 rounded-2xl border border-line bg-surface p-1 shadow-card"
    >
      {items.map((tab) => {
        const selected = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            id={`${id}-tab-${tab.value}`}
            data-tab={tab.value}
            aria-selected={selected}
            aria-controls={selected ? `${id}-panel` : undefined}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.value)}
            className={cn(
              "flex items-center gap-2 rounded-xl px-3 py-2 sm:px-4 text-sm font-medium transition-all duration-200",
              selected ? "bg-brand-1/12 text-brand-ink" : "text-muted hover:bg-surface-2 hover:text-fg",
            )}
          >
            {tab.label}
            {Boolean(tab.count) && (
              <span
                className={cn(
                  "min-w-5 rounded-full px-1.5 py-0.5 text-center text-[11px] font-semibold leading-none",
                  tab.alert ? "bg-warning/15 text-warning" : "bg-surface-2 text-muted",
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function TabPanel({ id, value, children }: { id: string; value: string; children: React.ReactNode }) {
  return (
    <div
      key={value}
      role="tabpanel"
      id={`${id}-panel`}
      aria-labelledby={`${id}-tab-${value}`}
      className="animate-fade-up [animation-fill-mode:backwards]"
    >
      {children}
    </div>
  );
}
