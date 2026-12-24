"use client";

import { Stagger } from "@/components/shared/motion";
import { ArrowDownLeft, ArrowUpRight, Clock3, Lock, Users } from "lucide-react";
import { useState } from "react";
import { useBrand } from "@/components/providers/brand-provider";
import { ButtonLink } from "@/components/shared/button-link";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/loading";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBalance, useCustomerDeposits, useDeposits, useTransactions } from "./queries";
import { useCompany } from "@/features/provider/queries";
import { DiscountCard } from "@/features/packages/discount-card";
import type { Role } from "@/lib/auth/roles";
import { formatMoney, sumMinor, toMinor } from "@/lib/utils/money";
import { BalanceCard } from "./balance-card";
import { BalanceChart } from "./balance-chart";
import { CustomerDepositsPanel } from "./customer-deposits-panel";
import { DepositDialog } from "./deposit-dialog";
import { DepositsPanel } from "./deposits-panel";
import { ListState } from "./parts";
import { LedgerPanel } from "./ledger-panel";
import { TransactionsPanel } from "./transactions-panel";
import { UpcomingRenewalsCard } from "./upcoming-renewals-card";
import { RecentTransactions } from "./transactions-view";

type WalletTab = "transactions" | "ledger" | "deposits" | "requests";

const TabCount = ({ value }: { value: number }) => (
  <span className="rounded-full bg-warning/15 px-1.5 text-xs font-semibold text-warning tabular-nums">{value}</span>
);

interface Props {
  role: Role;
  initialTab?: string;
  addFunds?: boolean;
}

/** Resellers can only use the wallet once their company is approved. */
export function ProviderWallet(props: Omit<Props, "role">) {
  const company = useCompany();
  if (company.isPending) return <PageSkeleton />;
  if (company.isError) return <ErrorState error={company.error} onRetry={() => company.refetch()} />;

  if (company.data?.status !== "active") {
    return (
      <>
        <PageHeader title="Funds & wallet" description="Your balance, deposits and customer payments." />
        <Card>
          <EmptyState
            icon={Lock}
            title="Available after approval"
            description="Once your company is verified and active, you can add funds and approve customer deposits."
            action={<ButtonLink href="/company">Go to company</ButtonLink>}
          />
        </Card>
      </>
    );
  }
  return <WalletView role="provider" {...props} />;
}

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

export function WalletView({ role, initialTab, addFunds = false }: Props) {
  const provider = role === "provider";
  const { name } = useBrand();
  const approver = provider ? `the ${name} team` : name;

  const balance = useBalance(role);
  const deposits = useDeposits(role);
  const transactions = useTransactions(role);
  const requests = useCustomerDeposits(provider);

  const [tab, setTab] = useState<WalletTab>(
    provider
      ? initialTab === "deposits" || initialTab === "requests" || initialTab === "ledger"
        ? initialTab
        : "transactions"
      : "deposits",
  );
  const [adding, setAdding] = useState(addFunds);

  const closeDialog = () => {
    setAdding(false);
    // Drop `?add=1`, so that reloading doesn't open the dialog again.
    if (addFunds) window.history.replaceState(null, "", window.location.pathname);
  };

  const history = transactions.data ?? [];
  const mine = deposits.data ?? [];
  const customers = requests.data ?? [];
  const currency = balance.data?.currency ?? "BDT";
  const money = (minor: number) => formatMoney(minor, currency);

  const pending = mine.filter((d) => d.status === "pending");
  const waiting = customers.filter((d) => d.status === "pending");
  const incoming = history.filter((t) => toMinor(t.amount) > 0);
  const outgoing = history.filter((t) => toMinor(t.amount) < 0);
  // The API only returns the latest 100, so say when the totals are not the whole history.
  const scope = history.length >= 100 ? " of the latest 100" : "";

  return (
    <>
      <PageHeader
        title={provider ? "Funds & wallet" : "Wallet"}
        description={
          provider
            ? "Add money, follow every transaction and approve your customers' deposits."
            : "Add money and follow every transaction."
        }
      />

      <div className="space-y-5">
        <BalanceCard
          data={balance.data}
          failed={balance.isError}
          refreshing={balance.isFetching}
          onRefresh={() => {
            balance.refetch();
            deposits.refetch();
            transactions.refetch();
            if (provider) requests.refetch();
          }}
          owner={provider ? "Company wallet" : `${name} wallet`}
          note={
            pending.length
              ? `${money(sumMinor(pending, (d) => d.amount))} is waiting for approval.`
              : "Deposits are added after they are approved."
          }
          onAddFunds={() => setAdding(true)}
        />

        <Stagger className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            {...(provider ? { onClick: () => setTab("transactions") } : { href: "/transactions" })}
            icon={ArrowDownLeft}
            label="Money in"
            value={transactions.data ? money(sumMinor(incoming, (t) => t.amount)) : null}
            hint={`${count(incoming.length, "transaction")}${scope}`}
            tone="success"
          />
          <StatCard
            {...(provider ? { onClick: () => setTab("transactions") } : { href: "/transactions" })}
            icon={ArrowUpRight}
            label="Money out"
            value={transactions.data ? money(Math.abs(sumMinor(outgoing, (t) => t.amount))) : null}
            hint={`${count(outgoing.length, "transaction")}${scope}`}
            tone="danger"
          />
          {provider ? (
            <StatCard
              onClick={() => setTab("requests")}
              icon={Users}
              label="To approve"
              value={requests.data ? money(sumMinor(waiting, (d) => d.amount)) : null}
              hint={count(waiting.length, "customer deposit")}
              tone={waiting.length ? "warning" : "neutral"}
            />
          ) : (
            <StatCard
              onClick={() => setTab("deposits")}
              icon={Clock3}
              label="Pending"
              value={deposits.data ? money(sumMinor(pending, (d) => d.amount)) : null}
              hint={count(pending.length, "deposit")}
              tone={pending.length ? "warning" : "neutral"}
            />
          )}
        </Stagger>

        {provider && <UpcomingRenewalsCard currency={currency} onAddFunds={() => setAdding(true)} />}

        {provider && <DiscountCard />}

        {provider ? (
          history.length > 1 && <BalanceChart transactions={history} currency={currency} />
        ) : (
          <RecentTransactions />
        )}

        {provider ? (
          <Tabs value={tab} onValueChange={(v) => setTab(v as WalletTab)} className="gap-4">
            <TabsList aria-label="Wallet records" className="max-w-full justify-start overflow-x-auto">
              <TabsTrigger value="transactions">Transactions</TabsTrigger>
              <TabsTrigger value="ledger">Ledger</TabsTrigger>
              <TabsTrigger value="deposits">
                My deposits
                {pending.length > 0 && <TabCount value={pending.length} />}
              </TabsTrigger>
              {provider && (
                <TabsTrigger value="requests">
                  Customer deposits
                  {waiting.length > 0 && <TabCount value={waiting.length} />}
                </TabsTrigger>
              )}
            </TabsList>
            <TabsContent value="transactions">
              <ListState query={transactions}>
                <TransactionsPanel items={history} currency={currency} role={role} />
              </ListState>
            </TabsContent>
            <TabsContent value="ledger">
              <LedgerPanel currency={currency} />
            </TabsContent>
            <TabsContent value="deposits">
              <ListState query={deposits}>
                <DepositsPanel items={mine} role={role} onAddFunds={() => setAdding(true)} />
              </ListState>
            </TabsContent>
            {provider && (
              <TabsContent value="requests">
                <ListState query={requests}>
                  <CustomerDepositsPanel items={customers} />
                </ListState>
              </TabsContent>
            )}
          </Tabs>
        ) : (
          <section aria-labelledby="deposits-heading">
            <h2 id="deposits-heading" className="mb-3 text-base font-semibold">
              My deposits
            </h2>
            <ListState query={deposits}>
              <DepositsPanel items={mine} role={role} onAddFunds={() => setAdding(true)} />
            </ListState>
          </section>
        )}
      </div>

      <DepositDialog open={adding} onClose={closeDialog} role={role} balance={balance.data} approver={approver} />
    </>
  );
}
