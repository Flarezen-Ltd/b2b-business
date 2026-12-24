"use client";

import { ArrowDownLeft, ArrowUpRight, ReceiptText, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chips } from "@/components/shared/chips";
import { CopyButton } from "@/components/shared/copy-button";
import { TextField } from "@/components/shared/fields";
import { ListSkeleton } from "@/components/shared/loading";
import { PeriodPicker, usePeriod } from "@/components/shared/period-picker";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { StickyToolbar } from "@/components/shared/sticky-toolbar";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";
import { formatMoney, toMinor } from "@/lib/utils/money";
import type { LedgerEntry, LedgerType } from "@/types/api";
import { InvoiceLink } from "./invoice-dialog";
import { useLedger } from "./queries";
import { DepositBadge } from "./parts";

type TypeFilter = LedgerType | "all";
type StatusFilter = "all" | "completed" | "pending" | "failed";

const TYPE_LABEL: Record<LedgerType, string> = {
  deposit: "Deposit",
  order: "Order",
  renewal: "Renewal",
  refund: "Refund",
  other: "Other",
};

const TYPES: { value: TypeFilter; label: string }[] = [
  { value: "all", label: "All" },
  ...(Object.keys(TYPE_LABEL) as LedgerType[]).map((value) => ({ value, label: TYPE_LABEL[value] })),
];

const STATUSES: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Any status" },
  { value: "completed", label: "Completed" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Rejected" },
];

function Total({ label, value, tone }: { label: string; value: string; tone?: "success" | "danger" }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p
        className={cn(
          "truncate text-base font-semibold tabular-nums",
          tone === "success" && "text-success",
          tone === "danger" && "text-destructive",
        )}
      >
        {value}
      </p>
    </div>
  );
}

function Entry({ entry, currency }: { entry: LedgerEntry; currency: string }) {
  const minor = toMinor(entry.amount);
  const out = minor < 0;
  const moved = entry.status === "completed";
  const Icon = out ? ArrowUpRight : ArrowDownLeft;
  return (
    <li className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-muted/40">
      <span
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-lg",
          !moved
            ? "bg-muted text-muted-foreground"
            : out
              ? "bg-destructive/10 text-destructive"
              : "bg-success/10 text-success",
        )}
      >
        <Icon className="size-4" aria-label={out ? "Money out" : "Money in"} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-medium">{entry.description}</p>
        <p className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>{formatDate(entry.created_at)}</span>
          <span>{TYPE_LABEL[entry.type]}</span>
          {!moved && <DepositBadge status={entry.status} />}
          {entry.reference && (
            <span className="flex min-w-0 items-center gap-1">
              <span className="truncate font-mono">{entry.reference}</span>
              <CopyButton value={entry.reference} label="reference" />
            </span>
          )}
          {entry.invoice_id && <InvoiceLink role="provider" id={entry.invoice_id} />}
        </p>
      </div>
      <div className="shrink-0 text-right tabular-nums">
        <p
          className={cn(
            "text-sm font-semibold",
            !moved ? "text-muted-foreground" : out ? "text-destructive" : "text-success",
            entry.status === "failed" && "line-through",
          )}
        >
          {formatMoney(minor, currency, { signed: true })}
        </p>
        {entry.balance_after !== null && (
          <p className="text-xs text-muted-foreground">{formatMoney(toMinor(entry.balance_after), currency)}</p>
        )}
      </div>
    </li>
  );
}

/** Every payment in and out of the owner's wallet, or of one customer's, with totals for the period. */
export function LedgerPanel({ customerId, currency = "BDT" }: { customerId?: number; currency?: string }) {
  const period = usePeriod("30");
  const [type, setType] = useState<TypeFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);

  // The list is read from the API, so typing waits a moment instead of asking on every key.
  useEffect(() => {
    const id = setTimeout(() => {
      setQ(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [search]);

  const { start, end } = period.range;
  const ledger = useLedger(
    {
      customer: customerId,
      start,
      end,
      type: type === "all" ? undefined : type,
      status: status === "all" ? undefined : status,
      q: q || undefined,
      page,
    },
    !period.invalid,
  );
  const data = ledger.data;
  const money = (value: string) => formatMoney(toMinor(value), currency);
  const filtered = type !== "all" || status !== "all" || Boolean(q);
  const reset =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setPage(1);
    };

  return (
    <Card className="scroll-mt-16 gap-0 overflow-clip py-0">
      <PeriodPicker
        period={{
          ...period,
          setPreset: reset(period.setPreset),
          setFrom: reset(period.setFrom),
          setTo: reset(period.setTo),
        }}
      />

      {data && (
        <div className="grid grid-cols-2 gap-4 border-t border-border bg-muted/30 px-5 py-4 sm:grid-cols-3 lg:grid-cols-5">
          <Total label="Opening balance" value={money(data.opening_balance)} />
          <Total label="Money in" value={money(data.total_in)} tone="success" />
          <Total label="Money out" value={money(data.total_out)} tone="danger" />
          <Total label="Closing balance" value={money(data.closing_balance)} />
          <Total label="Pending deposits" value={money(data.pending_total)} />
        </div>
      )}

      <StickyToolbar className="flex flex-col gap-3 border-t border-border p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Chips label="Filter by type" value={type} onChange={reset(setType)} options={TYPES} />
          <div className="relative sm:w-64">
            <Search
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <TextField
              type="search"
              aria-label="Search the ledger"
              placeholder="Search description or reference"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 pl-9"
            />
          </div>
        </div>
        <Chips label="Filter by status" value={status} onChange={reset(setStatus)} options={STATUSES} />
      </StickyToolbar>

      {period.invalid ? null : ledger.isPending ? (
        <ListSkeleton rows={5} />
      ) : ledger.isError && !data ? (
        <ErrorState error={ledger.error} onRetry={() => ledger.refetch()} />
      ) : data && !data.entries.length ? (
        <EmptyState
          icon={ReceiptText}
          title={filtered ? "Nothing matches" : "No payments in this period"}
          description={filtered ? "Try another filter or search." : "Pick a longer period to see earlier payments."}
        />
      ) : data ? (
        <>
          <ul className={cn("divide-y divide-border border-t border-border", ledger.isPlaceholderData && "opacity-60")}>
            {data.entries.map((entry) => (
              <Entry key={entry.id} entry={entry} currency={currency} />
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3 text-xs text-muted-foreground">
            <span>
              {data.count} {data.count === 1 ? "entry" : "entries"} · page {data.page} of {Math.max(data.pages, 1)}
            </span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((n) => n - 1)}>
                Previous
              </Button>
              <Button variant="outline" size="sm" disabled={page >= data.pages} onClick={() => setPage((n) => n + 1)}>
                Next
              </Button>
            </div>
          </div>
        </>
      ) : null}
    </Card>
  );
}
