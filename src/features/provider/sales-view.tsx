"use client";

import { Coins, Download, PiggyBank, Receipt, Search, ShoppingCart, TrendingUp } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Chips } from "@/components/ui/chips";
import { TextField } from "@/components/ui/fields";
import { Skeleton } from "@/components/ui/spinner";
import { StatTile } from "@/components/ui/stat-tile";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { ServerStatusBadge } from "@/features/servers/parts";
import { useSalesReport } from "@/hooks/queries";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";
import { formatMoney, toMinor } from "@/lib/utils/money";
import type { SalesOrder, SalesPlan } from "@/types/api";
import { ActiveGate } from "./active-gate";

type Preset = "7" | "30" | "90" | "all" | "custom";

const DAY = 86_400_000;
const startOfDay = (ms: number) => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};
/** `yyyy-mm-dd` from a date input, as a local-midnight timestamp. */
const fromInput = (value: string) => {
  const [y, m, d] = value.split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d).getTime() : NaN;
};

const PROFIT_TONE = (minor: number) => (minor < 0 ? "text-danger" : minor > 0 ? "text-success" : "text-muted");

/** A spreadsheet opens a cell starting with = + - @ as a formula, so those are defused. */
const csvCell = (value: string | number) => {
  const text = String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};

function exportOrders(orders: SalesOrder[]) {
  const head = [
    "Server",
    "Hostname",
    "Plan",
    "Status",
    "Customer",
    "Email",
    "Payments",
    "Last charged",
    "Revenue",
    "Cost",
    "Profit",
  ];
  const rows = orders.map((o) => [
    o.vm_id,
    o.hostname,
    o.plan,
    o.status,
    o.customer_name,
    o.customer_email,
    o.payments,
    o.last_charged_at,
    o.revenue,
    o.total_cost,
    o.profit,
  ]);
  const csv = [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `sales-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function PlanBars({ plans }: { plans: SalesPlan[] }) {
  const top = Math.max(1, ...plans.map((p) => Math.abs(toMinor(p.profit))));
  return (
    <ol className="space-y-4">
      {plans.map((plan, i) => {
        const profit = toMinor(plan.profit);
        return (
          <li
            key={plan.plan_id}
            className="animate-fade-up [animation-fill-mode:backwards]"
            style={{ animationDelay: `${i * 70}ms` }}
          >
            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-medium">{plan.plan}</span>
              <span className={cn("shrink-0 font-semibold tabular-nums", PROFIT_TONE(profit))}>
                {formatMoney(profit, "BDT", { signed: true })}
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-surface-2">
              <div
                className={cn(
                  "h-full origin-left animate-[grow-x_0.8s_ease-out_backwards] rounded-full",
                  profit < 0 ? "bg-danger" : "bg-brand-gradient",
                )}
                style={{
                  width: `${Math.max(2, (Math.abs(profit) / top) * 100)}%`,
                  animationDelay: `${150 + i * 70}ms`,
                }}
              />
            </div>
            <p className="mt-1 text-xs text-muted">
              {plan.orders} order{plan.orders === 1 ? "" : "s"} · {plan.renewals} renewal
              {plan.renewals === 1 ? "" : "s"} · revenue {formatMoney(toMinor(plan.revenue))} · cost{" "}
              {formatMoney(toMinor(plan.total_cost))}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

function OrdersTable({ orders }: { orders: SalesOrder[] }) {
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(20);
  const query = search.trim().toLowerCase();
  const matches = orders.filter(
    (o) =>
      !query ||
      `${o.hostname} ${o.plan} ${o.customer_name} ${o.customer_email} #${o.vm_id}`.toLowerCase().includes(query),
  );

  return (
    <Card className="overflow-hidden">
      <CardHeader
        title="Recent charges"
        description={`The ${orders.length} servers charged most recently.`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-56">
              <Search
                aria-hidden
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
              />
              <TextField
                type="search"
                aria-label="Search charges"
                placeholder="Server, plan or customer"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setLimit(20);
                }}
                className="h-9 pl-9"
              />
            </div>
            <Button variant="outline" size="sm" onClick={() => exportOrders(orders)} disabled={!orders.length}>
              <Download className="size-3.5" /> Export CSV
            </Button>
          </div>
        }
      />
      {matches.length ? (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[52rem] text-left text-sm">
              <caption className="sr-only">Servers charged most recently, with revenue, cost and profit</caption>
              <thead className="text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Server
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Customer
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Payments
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Revenue
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Cost
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Profit
                  </th>
                </tr>
              </thead>
              <tbody>
                {matches.slice(0, limit).map((o) => {
                  const profit = toMinor(o.profit);
                  return (
                    <tr key={o.vm_id} className="border-t border-line transition-colors hover:bg-surface-2/40">
                      <td className="px-4 py-3">
                        <p className="break-all font-medium leading-tight">{o.hostname}</p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                          {o.plan} <ServerStatusBadge status={o.status} />
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium leading-tight">{o.customer_name}</p>
                        <p className="break-all text-xs text-muted">{o.customer_email}</p>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {o.payments}
                        <p className="text-xs text-muted">{formatDate(o.last_charged_at, false)}</p>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatMoney(toMinor(o.revenue))}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-muted">
                        {formatMoney(toMinor(o.total_cost))}
                      </td>
                      <td className={cn("px-4 py-3 text-right font-semibold tabular-nums", PROFIT_TONE(profit))}>
                        {formatMoney(profit, "BDT", { signed: true })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {matches.length > limit && (
            <div className="border-t border-line p-3 text-center">
              <Button variant="ghost" size="sm" onClick={() => setLimit((n) => n + 20)}>
                Show more ({matches.length - limit} left)
              </Button>
            </div>
          )}
        </>
      ) : (
        <EmptyState icon={Search} title="Nothing matches" description="Try another search." />
      )}
    </Card>
  );
}

function Report() {
  const [preset, setPreset] = useState<Preset>("30");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  // Fixed when the page opens, so the same range keeps the same cache key.
  const [now] = useState(() => Date.now());

  const range = useMemo(() => {
    if (preset === "all") return {};
    if (preset === "custom") {
      const start = fromInput(from);
      const end = fromInput(to);
      return {
        start: Number.isNaN(start) ? undefined : new Date(start).toISOString(),
        // "Charges before this time": the picked day is included, so the range ends the day after.
        end: Number.isNaN(end) ? undefined : new Date(end + DAY).toISOString(),
      };
    }
    return { start: new Date(startOfDay(now - (Number(preset) - 1) * DAY)).toISOString() };
  }, [preset, from, to, now]);

  const report = useSalesReport(range);
  const invalidRange = preset === "custom" && Boolean(range.start && range.end && range.start >= range.end);

  const data = report.data;
  const totals = data?.totals;
  const revenue = toMinor(totals?.revenue);
  const profit = toMinor(totals?.profit);
  const margin = revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : 0;

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-end lg:justify-between">
          <Chips
            label="Period"
            value={preset}
            onChange={setPreset}
            options={[
              { value: "7", label: "Last 7 days" },
              { value: "30", label: "Last 30 days" },
              { value: "90", label: "Last 90 days" },
              { value: "all", label: "All time" },
              { value: "custom", label: "Custom" },
            ]}
          />
          {preset === "custom" && (
            <div className="flex animate-fade-up flex-wrap items-end gap-3">
              <TextField
                type="date"
                label="From"
                value={from}
                max={to || undefined}
                onChange={(e) => setFrom(e.target.value)}
              />
              <TextField
                type="date"
                label="To"
                value={to}
                min={from || undefined}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>
          )}
        </div>
        {invalidRange && (
          <p role="alert" className="border-t border-line px-4 py-2.5 text-sm text-danger">
            The end date has to be after the start date.
          </p>
        )}
      </Card>

      {report.isPending ? (
        <div className="space-y-5" aria-busy="true" aria-label="Loading report">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-36" />
            ))}
          </div>
          <Skeleton className="h-72" />
        </div>
      ) : !data || !totals ? (
        <Card>
          <ErrorState error={report.error} onRetry={() => report.refetch()} />
        </Card>
      ) : (
        <div
          className={cn("space-y-5 transition-opacity", report.isFetching && "opacity-60")}
          aria-busy={report.isFetching}
        >
          <div className="grid grid-cols-2 gap-3 stagger sm:gap-4 xl:grid-cols-4">
            <StatTile icon={ShoppingCart} label="Sales" value={String(totals.sales)} hint="Orders and renewals" />
            <StatTile icon={Coins} label="Revenue" value={formatMoney(revenue)} hint="Paid by your customers" />
            <StatTile
              icon={Receipt}
              label="Cost"
              value={formatMoney(toMinor(totals.total_cost))}
              hint="Paid to MetroVPS"
              tone="warning"
            />
            <StatTile
              icon={profit < 0 ? TrendingUp : PiggyBank}
              label="Profit"
              value={formatMoney(profit, "BDT", { signed: true })}
              hint={revenue > 0 ? `${margin}% margin` : "No sales in this period"}
              tone={profit < 0 ? "danger" : profit > 0 ? "success" : "neutral"}
            />
          </div>

          {totals.sales === 0 && !data.orders.length ? (
            <Card>
              <EmptyState
                icon={Receipt}
                title="No sales in this period"
                description="Charges appear here once your customers order or renew servers. Try a longer period."
              />
            </Card>
          ) : (
            <>
              {revenue > 0 && (
                <Card>
                  <CardHeader
                    title="Where the money goes"
                    description="Each taka your customers paid, split between cost and profit."
                  />
                  <CardBody>
                    <div
                      role="img"
                      aria-label={`Of ${formatMoney(revenue)} revenue, ${formatMoney(toMinor(totals.total_cost))} was cost and ${formatMoney(profit)} was profit.`}
                      className="flex h-4 overflow-hidden rounded-full bg-surface-2"
                    >
                      <span
                        className="h-full origin-left animate-[grow-x_0.9s_ease-out_backwards] bg-warning/70"
                        style={{
                          width: `${Math.min(100, Math.max(0, (toMinor(totals.total_cost) / revenue) * 100))}%`,
                        }}
                      />
                      <span
                        className={cn(
                          "h-full flex-1 origin-left animate-[grow-x_1.1s_ease-out_backwards]",
                          profit < 0 ? "bg-danger" : "bg-success",
                        )}
                      />
                    </div>
                    <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="size-2.5 rounded-full bg-warning/70" /> Cost to MetroVPS
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="size-2.5 rounded-full bg-success" /> Your profit
                      </span>
                    </div>
                  </CardBody>
                </Card>
              )}
              {data.plans.length > 0 && (
                <Card>
                  <CardHeader title="Profit by plan" description="Most profitable first." />
                  <CardBody>
                    <PlanBars plans={data.plans} />
                  </CardBody>
                </Card>
              )}
              <OrdersTable orders={data.orders} />
            </>
          )}
          {report.isError && (
            <p role="alert" className="text-center text-xs text-danger">
              We couldn&apos;t refresh the report. Showing what we had.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function SalesView() {
  return (
    <ActiveGate title="Sales & profit" description="What your customers paid, what it cost you, and what you kept.">
      <Report />
    </ActiveGate>
  );
}
