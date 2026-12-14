"use client";

import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/spinner";
import { ErrorState } from "@/components/ui/states";
import { StatusBadge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";
import type { Deposit, DepositStatus } from "@/types/api";

export const DEPOSIT_LABEL: Record<DepositStatus, string> = {
  pending: "Pending",
  completed: "Completed",
  // A rejected deposit is stored as `failed`.
  failed: "Rejected",
  cancelled: "Cancelled",
};

export const DepositBadge = ({ status }: { status: DepositStatus }) => (
  <StatusBadge status={status} label={DEPOSIT_LABEL[status]} />
);

export type StatusFilter = DepositStatus | "all";

/** Status filter choices with how many deposits each one holds. */
export const statusOptions = (items: Deposit[]) => [
  { value: "all" as const, label: "All", count: items.length },
  ...(["pending", "completed", "failed", "cancelled"] as const)
    .map((value) => ({ value, label: DEPOSIT_LABEL[value], count: items.filter((d) => d.status === value).length }))
    // Cancelled deposits are rare; only offer the filter when there is one.
    .filter((o) => o.value !== "cancelled" || o.count),
];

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

/** Loading and failure states shared by the three wallet lists. */
export function ListState({
  query,
  children,
}: {
  query: { isPending: boolean; isError: boolean; data: unknown; error: unknown; refetch: () => unknown };
  children: ReactNode;
}) {
  if (query.isPending) {
    return (
      <Card>
        <div role="status" aria-label="Loading" className="space-y-3 p-5">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 w-full rounded-xl" />
          ))}
        </div>
      </Card>
    );
  }
  // A failed background refresh keeps showing what is already there.
  if (query.isError && !query.data) {
    return (
      <Card>
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      </Card>
    );
  }
  return children;
}
