"use client";

import { ListSkeleton } from "@/components/shared/loading";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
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
      <Card role="status" aria-label="Loading" className="py-0">
        <ListSkeleton />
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
