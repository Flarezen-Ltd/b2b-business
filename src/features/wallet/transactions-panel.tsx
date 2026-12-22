"use client";

import { StickyToolbar } from "@/components/shared/sticky-toolbar";
import { ArrowDownLeft, ArrowUpRight, ReceiptText, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chips } from "@/components/shared/chips";
import { CopyButton } from "@/components/shared/copy-button";
import { TextField } from "@/components/shared/fields";
import { EmptyState } from "@/components/shared/states";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";
import { formatMoney, toMinor } from "@/lib/utils/money";
import type { Role } from "@/lib/auth/roles";
import type { WalletTransaction } from "@/types/api";
import { InvoiceLink } from "./invoice-dialog";

const PAGE = 15;
type Direction = "all" | "in" | "out";

export function TransactionsPanel({
  items,
  currency,
  role,
}: {
  items: WalletTransaction[];
  currency: string;
  role: Role;
}) {
  const [direction, setDirection] = useState<Direction>("all");
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(PAGE);

  const query = search.trim().toLowerCase();
  const matches = items.filter(
    (t) =>
      (direction === "all" || (direction === "out") === toMinor(t.amount) < 0) &&
      (!query || `${t.description} ${t.tran_id ?? ""}`.toLowerCase().includes(query)),
  );

  // Consecutive rows of one day share a heading; the list is already newest first.
  const days: { day: string; rows: WalletTransaction[] }[] = [];
  for (const row of matches.slice(0, limit)) {
    const day = formatDate(row.created_at, false);
    if (days.at(-1)?.day !== day) days.push({ day, rows: [] });
    days.at(-1)!.rows.push(row);
  }

  return (
    <Card className="scroll-mt-16 gap-0 overflow-clip py-0">
      <StickyToolbar className="flex flex-col gap-3 rounded-t-xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <Chips
          label="Filter by direction"
          value={direction}
          onChange={(value) => {
            setDirection(value);
            setLimit(PAGE);
          }}
          options={[
            { value: "all", label: "All" },
            { value: "in", label: "Money in" },
            { value: "out", label: "Money out" },
          ]}
        />
        <div className="relative sm:w-64">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <TextField
            type="search"
            aria-label="Search transactions"
            placeholder="Search description or ID"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setLimit(PAGE);
            }}
            className="h-10 pl-9"
          />
        </div>
      </StickyToolbar>
      {!matches.length ? (
        <EmptyState
          icon={ReceiptText}
          title={items.length ? "Nothing matches" : "No transactions yet"}
          description={
            items.length
              ? "Try another filter or search."
              : "Once a deposit is approved, every change to your balance shows up here."
          }
        />
      ) : (
        <>
          {days.map(({ day, rows }) => (
            <section key={day} aria-label={day}>
              <h3 className="bg-muted/50 px-5 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {day}
              </h3>
              <ul className="divide-y divide-border">
                {rows.map((t) => {
                  const minor = toMinor(t.amount);
                  const out = minor < 0;
                  const Icon = out ? ArrowUpRight : ArrowDownLeft;
                  return (
                    <li
                      key={t.id}
                      className="group flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-muted/40"
                    >
                      <span
                        className={cn(
                          "grid size-9 shrink-0 place-items-center rounded-lg transition-transform duration-300",
                          out ? "bg-destructive/10 text-destructive" : "bg-success/10 text-success",
                        )}
                      >
                        <Icon className="size-4" aria-label={out ? "Money out" : "Money in"} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-medium">{t.description}</p>
                        <p className="flex min-w-0 flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                          <span>{formatDate(t.created_at)}</span>
                          {t.tran_id && (
                            <span className="flex min-w-0 items-center gap-1">
                              <span className="truncate font-mono">{t.tran_id}</span>
                              <CopyButton value={t.tran_id} label="transaction ID" />
                            </span>
                          )}
                          {t.invoice_id && <InvoiceLink role={role} id={t.invoice_id} />}
                        </p>
                      </div>
                      <div className="shrink-0 text-right tabular-nums">
                        <p className={cn("text-sm font-semibold", out ? "text-destructive" : "text-success")}>
                          {formatMoney(minor, currency, { signed: true })}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatMoney(toMinor(t.balance_after), currency)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3 text-xs text-muted-foreground">
            <span>
              Showing {Math.min(limit, matches.length)} of {matches.length}
              {items.length >= 100 && " · only the latest 100 transactions are available"}
            </span>
            {matches.length > limit && (
              <Button variant="outline" size="sm" onClick={() => setLimit((n) => n + PAGE)}>
                Show more
              </Button>
            )}
          </div>
        </>
      )}
    </Card>
  );
}
