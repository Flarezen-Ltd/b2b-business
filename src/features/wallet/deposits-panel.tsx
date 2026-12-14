"use client";

import { Ban, CheckCircle2, Clock3, PiggyBank, XCircle, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chips } from "@/components/ui/chips";
import { CopyButton } from "@/components/ui/copy-button";
import { EmptyState } from "@/components/ui/states";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";
import { formatMoney, toMinor } from "@/lib/utils/money";
import type { Deposit, DepositStatus } from "@/types/api";
import { DEPOSIT_LABEL, DepositBadge, statusOptions, type StatusFilter } from "./parts";

const PAGE = 15;

const DEPOSIT_ICON: Record<DepositStatus, { icon: LucideIcon; tone: string }> = {
  pending: { icon: Clock3, tone: "bg-warning/12 text-warning" },
  completed: { icon: CheckCircle2, tone: "bg-success/12 text-success" },
  failed: { icon: XCircle, tone: "bg-danger/10 text-danger" },
  cancelled: { icon: Ban, tone: "bg-surface-2 text-muted" },
};

export function DepositsPanel({ items, onAddFunds }: { items: Deposit[]; onAddFunds: () => void }) {
  const [status, setStatus] = useState<StatusFilter>("all");
  const [limit, setLimit] = useState(PAGE);
  const matches = items.filter((d) => status === "all" || d.status === status);

  return (
    <Card>
      <div className="border-b border-line p-4">
        <Chips
          label="Filter by status"
          value={status}
          onChange={(value) => {
            setStatus(value);
            setLimit(PAGE);
          }}
          options={statusOptions(items)}
        />
      </div>
      {!matches.length ? (
        <EmptyState
          icon={PiggyBank}
          title={
            items.length
              ? `No ${status === "all" ? "" : DEPOSIT_LABEL[status].toLowerCase()} deposits`
              : "No deposits yet"
          }
          description={items.length ? "Try another filter." : "Add funds and your deposit will appear here."}
          action={items.length ? undefined : <Button onClick={onAddFunds}>Add funds</Button>}
        />
      ) : (
        <ul className="divide-y divide-line">
          {matches.slice(0, limit).map((d) => {
            const { icon: Icon, tone } = DEPOSIT_ICON[d.status];
            return (
              <li key={d.id} className="group flex gap-3 px-5 py-4 transition-colors hover:bg-surface-2/40">
                <span
                  className={cn(
                    "grid size-10 shrink-0 place-items-center rounded-xl transition-transform duration-300 group-hover:scale-110",
                    tone,
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <p className="font-display text-base font-semibold tabular-nums">
                      {formatMoney(toMinor(d.amount), d.currency)}
                    </p>
                    <DepositBadge status={d.status} />
                  </div>
                  <p className="mt-0.5 break-all text-sm text-muted">Reference: {d.gateway_ref || "—"}</p>
                  <p className="flex min-w-0 items-center gap-1 text-xs text-muted">
                    <span className="truncate font-mono">{d.tran_id}</span>
                    <CopyButton value={d.tran_id} label="transaction ID" />
                  </p>
                  <p className="text-xs text-muted">
                    Submitted {formatDate(d.created_at)}
                    {d.completed_at && ` · Completed ${formatDate(d.completed_at)}`}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {matches.length > limit && (
        <div className="border-t border-line p-3 text-center">
          <Button variant="secondary" size="sm" onClick={() => setLimit((n) => n + PAGE)}>
            Show more
          </Button>
        </div>
      )}
    </Card>
  );
}
