"use client";

import { ArrowDownLeft, ArrowRight, ArrowUpRight, ReceiptText, Scale } from "lucide-react";
import Link from "next/link";
import { ButtonLink } from "@/components/shared/button-link";
import { PageSkeleton } from "@/components/shared/loading";
import { Stagger } from "@/components/shared/motion";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney, sumMinor, toMinor } from "@/lib/utils/money";
import { BalanceChart } from "./balance-chart";
import { useBalance, useTransactions } from "./queries";
import { TransactionRow, TransactionsPanel } from "./transactions-panel";

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

/** The customer's full wallet history on its own page: totals, the balance over time and every transaction. */
export function CustomerTransactionsView() {
  const balance = useBalance("customer");
  const transactions = useTransactions("customer");
  const currency = balance.data?.currency ?? "BDT";
  const money = (minor: number) => formatMoney(minor, currency);

  if (transactions.isPending) return <PageSkeleton />;
  if (!transactions.data) return <ErrorState error={transactions.error} onRetry={() => transactions.refetch()} />;

  const history = transactions.data;
  const incoming = history.filter((t) => toMinor(t.amount) > 0);
  const outgoing = history.filter((t) => toMinor(t.amount) < 0);
  // The API only returns the latest 100, so say when the totals are not the whole history.
  const scope = history.length >= 100 ? " of the latest 100" : "";

  return (
    <>
      <PageHeader
        title="Transactions"
        description="Every deposit, order and renewal that changed your wallet balance."
        actions={<ButtonLink href="/wallet?add=1">Add funds</ButtonLink>}
      />
      <div className="space-y-5">
        <Stagger className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            icon={Scale}
            label="Balance"
            value={balance.data ? money(toMinor(balance.data.balance)) : null}
            hint="Pays renewals"
            href="/wallet"
          />
          <StatCard
            icon={ArrowDownLeft}
            label="Money in"
            value={money(sumMinor(incoming, (t) => t.amount))}
            hint={`${count(incoming.length, "transaction")}${scope}`}
            tone="success"
          />
          <StatCard
            icon={ArrowUpRight}
            label="Money out"
            value={money(Math.abs(sumMinor(outgoing, (t) => t.amount)))}
            hint={`${count(outgoing.length, "transaction")}${scope}`}
            tone="danger"
          />
        </Stagger>
        {history.length > 1 && <BalanceChart transactions={history} currency={currency} />}
        <TransactionsPanel items={history} currency={currency} role="customer" />
      </div>
    </>
  );
}

const RECENT = 5;

/** The latest few transactions, for the wallet page. */
export function RecentTransactions() {
  const balance = useBalance("customer");
  const transactions = useTransactions("customer");
  const currency = balance.data?.currency ?? "BDT";
  const recent = transactions.data?.slice(0, RECENT) ?? [];

  return (
    <Card className="gap-0 overflow-clip py-0">
      <CardHeader className="border-b border-border py-4">
        <CardTitle>Recent transactions</CardTitle>
        <CardDescription>What last changed your balance.</CardDescription>
        <CardAction>
          <Link
            href="/transactions"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            View all <ArrowRight className="size-4" aria-hidden />
          </Link>
        </CardAction>
      </CardHeader>
      {transactions.isPending ? (
        <div className="h-32 animate-pulse bg-muted/40" aria-busy="true" aria-label="Loading" />
      ) : transactions.isError ? (
        <ErrorState error={transactions.error} onRetry={() => transactions.refetch()} />
      ) : recent.length ? (
        <ul className="divide-y divide-border">
          {recent.map((t) => (
            <TransactionRow key={t.id} t={t} currency={currency} role="customer" />
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={ReceiptText}
          title="No transactions yet"
          description="Once a deposit is approved, every change to your balance shows up here."
        />
      )}
    </Card>
  );
}
