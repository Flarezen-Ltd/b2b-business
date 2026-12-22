"use client";

import { StickyToolbar } from "@/components/shared/sticky-toolbar";
import { Ban, CheckCircle2, Clock3, PiggyBank, XCircle, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chips } from "@/components/shared/chips";
import { CopyButton } from "@/components/shared/copy-button";
import { EmptyState } from "@/components/shared/states";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";
import { formatMoney, toMinor } from "@/lib/utils/money";
import type { Role } from "@/lib/auth/roles";
import type { Deposit, DepositStatus } from "@/types/api";
import { InvoiceLink } from "./invoice-dialog";
import { DEPOSIT_LABEL, DepositBadge, statusOptions, type StatusFilter } from "./parts";

const PAGE = 15;

const DEPOSIT_ICON: Record<DepositStatus, { icon: LucideIcon; tone: string }> = {
  pending: { icon: Clock3, tone: "bg-warning/12 text-warning" },
  completed: { icon: CheckCircle2, tone: "bg-success/10 text-success" },
  failed: { icon: XCircle, tone: "bg-destructive/10 text-destructive" },
  cancelled: { icon: Ban, tone: "bg-muted text-muted-foreground" },
};

export function DepositsPanel({ items, role, onAddFunds }: { items: Deposit[]; role: Role; onAddFunds?: () => void }) {
  const [status, setStatus] = useState<StatusFilter>("all");
  const [limit, setLimit] = useState(PAGE);
  const matches = items.filter((d) => status === "all" || d.status === status);

  return (
    <Card className="scroll-mt-16 gap-0 overflow-clip py-0">
      <StickyToolbar className="rounded-t-xl p-4">
        <Chips
          label="Filter by status"
          value={status}
          onChange={(value) => {
            setStatus(value);
            setLimit(PAGE);
          }}
          options={statusOptions(items)}
        />
      </StickyToolbar>
      {!matches.length ? (
        <EmptyState
          icon={PiggyBank}
          title={
            items.length
              ? `No ${status === "all" ? "" : DEPOSIT_LABEL[status].toLowerCase()} deposits`
              : "No deposits yet"
          }
          description={
            items.length
              ? "Try another filter."
              : onAddFunds
                ? "Add funds and your deposit will appear here."
                : "Deposits show up here once they are made."
          }
          action={items.length || !onAddFunds ? undefined : <Button onClick={onAddFunds}>Add funds</Button>}
        />
      ) : (
        <ul className="divide-y divide-border">
          {matches.slice(0, limit).map((d) => {
            const { icon: Icon, tone } = DEPOSIT_ICON[d.status];
            return (
              <li key={d.id} className="group flex gap-3 px-5 py-4 transition-colors hover:bg-muted/40">
                <span
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-lg transition-transform duration-300",
                    tone,
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <p className="text-base font-semibold tabular-nums">{formatMoney(toMinor(d.amount), d.currency)}</p>
                    <DepositBadge status={d.status} />
                  </div>
                  <p className="mt-0.5 break-all text-sm text-muted-foreground">Reference: {d.gateway_ref || "—"}</p>
                  <p className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
                    <span className="truncate font-mono">{d.tran_id}</span>
                    <CopyButton value={d.tran_id} label="transaction ID" />
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Submitted {formatDate(d.created_at)}
                    {d.completed_at && ` · Completed ${formatDate(d.completed_at)}`}
                  </p>
                  {d.invoice_id && (
                    <p className="mt-1">
                      <InvoiceLink role={role} id={d.invoice_id} />
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {matches.length > limit && (
        <div className="border-t border-border p-3 text-center">
          <Button variant="outline" size="sm" onClick={() => setLimit((n) => n + PAGE)}>
            Show more
          </Button>
        </div>
      )}
    </Card>
  );
}
