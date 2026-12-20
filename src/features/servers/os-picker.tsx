"use client";

import { Check } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils/cn";
import type { OsImage } from "@/types/api";
import { OsIcon } from "./parts";

const versionOf = (image: OsImage) =>
  image.label.toLowerCase().startsWith(image.family.toLowerCase())
    ? image.label.slice(image.family.length).trim() || image.label
    : image.label;

/** Pick an operating system family, then one of its versions. */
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
  const families = useMemo(() => {
    const byFamily = new Map<string, OsImage[]>();
    for (const image of images) byFamily.set(image.family, [...(byFamily.get(image.family) ?? []), image]);
    return [...byFamily].sort(([a], [b]) => (a === "Other" ? 1 : b === "Other" ? -1 : a.localeCompare(b)));
  }, [images]);
  const selected = images.find((i) => i.value === value);
  const [opened, setOpened] = useState<string | null>(null);
  const family = selected?.family ?? opened;
  const versions = families.find(([name]) => name === family)?.[1] ?? [];

  if (!images.length) {
    return (
      <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
        No operating systems are available right now.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div role="radiogroup" aria-label="Operating system" className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {families.map(([name, list]) => {
          const active = name === family;
          return (
            <button
              key={name}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => {
                setOpened(name);
                if (!active) onChange(list[0].value);
              }}
              className={cn(
                "relative flex flex-col items-center gap-2 rounded-lg border bg-card px-2 py-3 text-center transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50",
                active && "border-primary bg-primary/5 ring-1 ring-primary hover:bg-primary/5",
              )}
            >
              {active && (
                <span className="absolute top-1.5 right-1.5 grid size-4 place-items-center rounded-full bg-primary text-primary-foreground">
                  <Check className="size-3" />
                </span>
              )}
              <OsIcon src={list[0].icon} label={name} className="size-9 border-0 bg-transparent" />
              <span className="w-full truncate text-xs font-medium">{name}</span>
            </button>
          );
        })}
      </div>

      {family && (
        <div className="space-y-2">
          <p className="text-sm font-medium">{family} version</p>
          <div role="radiogroup" aria-label={`${family} version`} className="flex flex-wrap gap-2">
            {versions.map((image) => {
              const active = image.value === value;
              return (
                <button
                  key={image.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChange(image.value)}
                  className={cn(
                    "h-8 rounded-md border px-3 text-sm transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    active && "border-primary bg-primary text-primary-foreground hover:bg-primary/90",
                  )}
                >
                  {versionOf(image)}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
