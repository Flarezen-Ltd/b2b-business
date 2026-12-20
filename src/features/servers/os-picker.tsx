"use client";

import { Check, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Chips } from "@/components/ui/chips";
import { TextField } from "@/components/ui/fields";
import { cn } from "@/lib/utils/cn";
import type { OsImage } from "@/types/api";
import { OsIcon } from "./parts";

/** Pick one operating system, with a search box and a filter per family. */
export function OsPicker({
  images,
  value,
  onChange,
  error,
}: {
  images: OsImage[];
  value: number | null;
  onChange: (value: number) => void;
  error?: string;
}) {
  const [family, setFamily] = useState("all");
  const [search, setSearch] = useState("");
  const families = useMemo(() => [...new Set(images.map((i) => i.family))].sort(), [images]);
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return images.filter((i) => (family === "all" || i.family === family) && (!q || i.label.toLowerCase().includes(q)));
  }, [images, family, search]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-48 flex-1 sm:max-w-xs">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
          />
          <TextField
            type="search"
            aria-label="Search operating systems"
            placeholder="Search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 pl-9"
          />
        </div>
        {families.length > 1 && (
          <Chips
            label="Family"
            value={family}
            onChange={setFamily}
            options={[{ value: "all", label: "All" }, ...families.map((f) => ({ value: f, label: f }))]}
          />
        )}
      </div>
      {visible.length ? (
        <div
          role="radiogroup"
          aria-label="Operating system"
          className="grid max-h-64 gap-2 overflow-y-auto pr-1 sm:grid-cols-2"
        >
          {visible.map((image) => {
            const selected = image.value === value;
            return (
              <button
                key={image.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onChange(image.value)}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-2.5 text-left transition-all",
                  selected
                    ? "border-brand-1 bg-brand-1/10"
                    : "border-line hover:-translate-y-0.5 hover:border-brand-1/50",
                )}
              >
                <OsIcon src={image.icon} label={image.family} className="size-10" />
                <span className="min-w-0 flex-1 text-sm leading-snug">{image.label}</span>
                {selected && <Check className="size-4 shrink-0 animate-pop text-brand-ink" />}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-muted">
          No operating system matches your search.
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
