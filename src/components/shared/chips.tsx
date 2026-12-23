"use client";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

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
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      spacing={1.5}
      aria-label={label}
      value={value}
      onValueChange={(next) => next && onChange(next as T)}
      className="flex-wrap shadow-none data-[variant=outline]:shadow-none"
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          className="rounded-md border-border px-3 text-xs shadow-none"
        >
          {option.label}
          {option.count !== undefined && <span className="tabular-nums opacity-60">{option.count}</span>}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
