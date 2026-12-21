"use client";

import Link from "next/link";
import { StatGridSkeleton, CardSkeleton } from "@/components/shared/loading";
import { Stagger } from "@/components/shared/motion";
import { Coins, Download, FileText, PiggyBank, Receipt, Search, ShoppingCart, TrendingUp } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { TextField } from "@/components/shared/fields";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { ServerStatusBadge } from "@/features/servers/parts";
import { useSalesReport } from "./queries";
import { cn } from "@/lib/utils/cn";
import { saveCsv } from "@/lib/utils/files";
import { PeriodPicker, usePeriod } from "@/components/shared/period-picker";
import { StickyToolbar } from "@/components/shared/sticky-toolbar";
import { formatDate } from "@/lib/utils/format";
import { formatMoney, toMinor } from "@/lib/utils/money";
import type { SalesOrder, SalesPlan } from "@/types/api";
import { ActiveGate } from "./active-gate";

const PROFIT_TONE = (minor: number) =>
  minor < 0 ? "text-destructive" : minor > 0 ? "text-success" : "text-muted-foreground";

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
  saveCsv(`sales-${new Date().toISOString().slice(0, 10)}.csv`, [head, ...rows]);
}

function PlanBars({ plans }: { plans: SalesPlan[] }) {
  const top = Math.max(1, ...plans.map((p) => Math.abs(toMinor(p.profit))));
  return (
    <ol className="space-y-4">
      {plans.map((plan, i) => {
        const profit = toMinor(plan.profit);
        return (
          <li key={plan.plan_id} className="" style={{ animationDelay: `${i * 70}ms` }}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-medium">{plan.plan}</span>
              <span className={cn("shrink-0 font-semibold tabular-nums", PROFIT_TONE(profit))}>
                {formatMoney(profit, "BDT", { signed: true })}
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-muted">
              <div
                className={cn("h-full origin-left rounded-full", profit < 0 ? "bg-destructive" : "bg-primary")}
                style={{
                  width: `${Math.max(2, (Math.abs(profit) / top) * 100)}%`,
                  animationDelay: `${150 + i * 70}ms`,
                }}
              />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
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
    <Card className="gap-0 overflow-clip py-0">
      <CardHeader className="py-6">
        <CardTitle>Recent charges</CardTitle>
        <CardDescription>{`The ${orders.length} servers charged most recently.`}</CardDescription>
      </CardHeader>
      {/* Its own box, so a new search starts from the top of the rows, not of the card's title. */}
      <div className="scroll-mt-14">
        <StickyToolbar className="flex items-center gap-2 border-t p-4">
          <div className="relative min-w-0 flex-1 sm:w-72 sm:flex-none">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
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
          <Button
            variant="outline"
            size="sm"
            className="ml-auto"
            onClick={() => exportOrders(orders)}
            disabled={!orders.length}
          >
            <Download className="size-3.5" /> Export CSV
          </Button>
        </StickyToolbar>
        {matches.length ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[52rem] text-left text-sm">
                <caption className="sr-only">Servers charged most recently, with revenue, cost and profit</caption>
                <thead className="text-xs uppercase tracking-wide text-muted-foreground">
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
                      <tr key={o.vm_id} className="border-t border-border transition-colors hover:bg-muted/40">
                        <td className="px-4 py-3">
                          <Link
                            href={`/services/${o.vm_id}`}
                            className="break-all font-medium leading-tight transition-colors hover:text-primary"
                          >
                            {o.hostname}
                          </Link>
                          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            {o.plan} <ServerStatusBadge status={o.status} />
                            <Link
                              href={`/services/${o.vm_id}#invoices`}
                              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                            >
                              <FileText className="size-3.5" aria-hidden /> Invoices
                            </Link>
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium leading-tight">{o.customer_name}</p>
                          <p className="break-all text-xs text-muted-foreground">{o.customer_email}</p>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {o.payments}
                          <p className="text-xs text-muted-foreground">{formatDate(o.last_charged_at, false)}</p>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">{formatMoney(toMinor(o.revenue))}</td>
                        <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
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
              <div className="border-t border-border p-3 text-center">
                <Button variant="ghost" size="sm" onClick={() => setLimit((n) => n + 20)}>
                  Show more ({matches.length - limit} left)
                </Button>
              </div>
            )}
          </>
        ) : (
          <EmptyState icon={Search} title="Nothing matches" description="Try another search." />
        )}
      </div>
    </Card>
  );
}

function Report() {
  const period = usePeriod();
  const { range } = period;
  const report = useSalesReport(range);

  const data = report.data;
  const totals = data?.totals;
  const revenue = toMinor(totals?.revenue);
  const profit = toMinor(totals?.profit);
  const margin = revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : 0;

  return (
    <div className="space-y-5">
      <div className="scroll-mt-14 space-y-5">
        <StickyToolbar className="rounded-xl border shadow-sm">
          <PeriodPicker period={period} />
        </StickyToolbar>

        {report.isPending ? (
          <div className="space-y-5" aria-busy="true" aria-label="Loading report">
            <StatGridSkeleton />
            <CardSkeleton chart />
            <CardSkeleton rows={4} />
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
            <Stagger className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
              <StatCard icon={ShoppingCart} label="Sales" value={String(totals.sales)} hint="Orders and renewals" />
              <StatCard icon={Coins} label="Revenue" value={formatMoney(revenue)} hint="Paid by your customers" />
              <StatCard
                icon={Receipt}
                label="Cost"
                value={formatMoney(toMinor(totals.total_cost))}
                hint="Paid to MetroVPS"
                tone="warning"
              />
              <StatCard
                icon={profit < 0 ? TrendingUp : PiggyBank}
                label="Profit"
                value={formatMoney(profit, "BDT", { signed: true })}
                hint={revenue > 0 ? `${margin}% margin` : "No sales in this period"}
                tone={profit < 0 ? "danger" : profit > 0 ? "success" : "neutral"}
              />
            </Stagger>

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
                    <CardHeader>
                      <CardTitle>Where the money goes</CardTitle>
                      <CardDescription>Each taka your customers paid, split between cost and profit.</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div
                        role="img"
                        aria-label={`Of ${formatMoney(revenue)} revenue, ${formatMoney(toMinor(totals.total_cost))} was cost and ${formatMoney(profit)} was profit.`}
                        className="flex h-4 overflow-hidden rounded-full bg-muted"
                      >
                        <span
                          className="h-full origin-left bg-warning/70"
                          style={{
                            width: `${Math.min(100, Math.max(0, (toMinor(totals.total_cost) / revenue) * 100))}%`,
                          }}
                        />
                        <span
                          className={cn("h-full flex-1 origin-left", profit < 0 ? "bg-destructive" : "bg-success")}
                        />
                      </div>
                      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="size-2.5 rounded-full bg-warning/70" /> Cost to MetroVPS
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="size-2.5 rounded-full bg-success" /> Your profit
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                )}
                {data.plans.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Profit by plan</CardTitle>
                      <CardDescription>Most profitable first.</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <PlanBars plans={data.plans} />
                    </CardContent>
                  </Card>
                )}
              </>
            )}
            {report.isError && (
              <p role="alert" className="text-center text-xs text-destructive">
                We couldn&apos;t refresh the report. Showing what we had.
              </p>
            )}
          </div>
        )}
      </div>

      {data && totals && (totals.sales > 0 || data.orders.length > 0) && (
        <div className={cn("transition-opacity", report.isFetching && "opacity-60")}>
          <OrdersTable orders={data.orders} />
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
