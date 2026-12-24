"use client";

import { useMemo, useState } from "react";
import { Chips } from "@/components/shared/chips";
import { TextField } from "@/components/shared/fields";

type Preset = "7" | "30" | "90" | "all" | "custom";

const DAY = 86_400_000;
const startOfDay = (ms: number) => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};
/** `yyyy-mm-dd` from a date input, as a local-midnight timestamp. */
const fromInput = (value: string) => {
  const [y, m, d] = value.split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d).getTime() : NaN;
};

/** A date range as ISO `start` (inclusive) and `end` (exclusive), for report filters. */
export function usePeriod(initial: Preset = "30") {
  const [preset, setPreset] = useState<Preset>(initial);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  // Fixed when the page opens, so the same range keeps the same cache key.
  const [now] = useState(() => Date.now());

  const range = useMemo((): { start?: string; end?: string } => {
    if (preset === "all") return {};
    if (preset === "custom") {
      const start = fromInput(from);
      const end = fromInput(to);
      return {
        start: Number.isNaN(start) ? undefined : new Date(start).toISOString(),
        // "Before this time": the picked day is included, so the range ends the day after.
        end: Number.isNaN(end) ? undefined : new Date(end + DAY).toISOString(),
      };
    }
    return { start: new Date(startOfDay(now - (Number(preset) - 1) * DAY)).toISOString() };
  }, [preset, from, to, now]);

  const invalid = preset === "custom" && Boolean(range.start && range.end && range.start >= range.end);
  return { preset, setPreset, from, setFrom, to, setTo, range, invalid };
}

export function PeriodPicker({ period }: { period: ReturnType<typeof usePeriod> }) {
  const { preset, setPreset, from, setFrom, to, setTo, invalid } = period;
  return (
    <>
      <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-end lg:justify-between">
        <Chips
          label="Period"
          value={preset}
          onChange={setPreset}
          options={[
            { value: "7", label: "Last 7 days" },
            { value: "30", label: "Last 30 days" },
            { value: "90", label: "Last 90 days" },
            { value: "all", label: "All time" },
            { value: "custom", label: "Custom" },
          ]}
        />
        {preset === "custom" && (
          <div className="grid grid-cols-2 gap-3 sm:flex sm:items-end">
            <TextField
              type="date"
              label="From"
              value={from}
              max={to || undefined}
              onChange={(e) => setFrom(e.target.value)}
              containerClassName="min-w-0 sm:w-44"
            />
            <TextField
              type="date"
              label="To"
              value={to}
              min={from || undefined}
              onChange={(e) => setTo(e.target.value)}
              containerClassName="min-w-0 sm:w-44"
            />
          </div>
        )}
      </div>
      {invalid && (
        <p role="alert" className="border-t border-border px-4 py-2.5 text-sm text-destructive">
          The end date has to be after the start date.
        </p>
      )}
    </>
  );
}
