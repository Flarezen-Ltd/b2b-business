"use client";

import { ArrowDownLeft, ArrowUpRight, ReceiptText, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chips } from "@/components/ui/chips";
import { CopyButton } from "@/components/ui/copy-button";
import { TextField } from "@/components/ui/fields";
import { EmptyState } from "@/components/ui/states";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";
import { formatMoney, toMinor } from "@/lib/utils/money";
import type { WalletTransaction } from "@/types/api";

const PAGE = 15;
type Direction = "all" | "in" | "out";

export function TransactionsPanel({ items, currency }: { items: WalletTransaction[]; currency: string }) {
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
    <Card>
      <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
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
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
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
      </div>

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
              <h3 className="bg-surface-2/50 px-5 py-2 text-xs font-semibold uppercase tracking-wide text-muted">
                {day}
              </h3>
              <ul className="divide-y divide-line">
                {rows.map((t) => {
                  const minor = toMinor(t.amount);
                  const out = minor < 0;
                  const Icon = out ? ArrowUpRight : ArrowDownLeft;
                  return (
                    <li
                      key={t.id}
                      className="group flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-surface-2/40"
                    >
                      <span
                        className={cn(
                          "grid size-10 shrink-0 place-items-center rounded-xl transition-transform duration-300 group-hover:scale-110",
                          out ? "bg-danger/10 text-danger" : "bg-success/12 text-success",
                        )}
                      >
                        <Icon className="size-5" aria-label={out ? "Money out" : "Money in"} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-medium">{t.description}</p>
                        <p className="flex min-w-0 flex-wrap items-center gap-x-3 text-xs text-muted">
                          <span>{formatDate(t.created_at)}</span>
                          {t.tran_id && (
                            <span className="flex min-w-0 items-center gap-1">
                              <span className="truncate font-mono">{t.tran_id}</span>
                              <CopyButton value={t.tran_id} label="transaction ID" />
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="shrink-0 text-right tabular-nums">
                        <p className={cn("text-sm font-semibold", out ? "text-danger" : "text-success")}>
                          {formatMoney(minor, currency, { signed: true })}
                        </p>
                        <p className="text-xs text-muted">{formatMoney(toMinor(t.balance_after), currency)}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 text-xs text-muted">
            <span>
              Showing {Math.min(limit, matches.length)} of {matches.length}
              {items.length >= 100 && " · only the latest 100 transactions are available"}
            </span>
            {matches.length > limit && (
              <Button variant="secondary" size="sm" onClick={() => setLimit((n) => n + PAGE)}>
                Show more
              </Button>
            )}
          </div>
        </>
      )}
    </Card>
  );
}
