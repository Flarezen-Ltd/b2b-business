"use client";

import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/spinner";
import { ErrorState } from "@/components/ui/states";
import { StatusBadge } from "@/components/ui/badge";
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
