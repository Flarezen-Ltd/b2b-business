"use client";

import {
  BanknoteArrowDown,
  ExternalLink,
  Package,
  Palette,
  Plus,
  Server,
  ServerOff,
  TrendingUp,
  UserRoundX,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { AttentionList, type AttentionItem } from "@/components/shared/attention-list";
import { ButtonLink } from "@/components/shared/button-link";
import { CardSkeleton } from "@/components/shared/loading";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { usePeriod } from "@/components/shared/period-picker";
import { StatCard, StatStrip } from "@/components/shared/stat-card";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe } from "@/features/account/queries";
import { useCatalog } from "@/features/packages/queries";
import { dueWithin, RenewalTimeline } from "@/features/servers/renewals";
import { ServiceList } from "@/features/servers/service-list";
import { useBalance, useCustomerDeposits } from "@/features/wallet/queries";
import { greeting } from "@/lib/utils/greeting";
import { formatMoney, sumMinor, toMinor } from "@/lib/utils/money";
import { portalUrl } from "@/lib/utils/portal";
import type { CompanyCustomer, CustomerVm } from "@/types/api";
import { useBrandSettings, useCompany, useCustomers, useCustomerServers, useSalesReport } from "./queries";
import { SetupView } from "./setup-view";

const SHOWN = 5;
const WARN_DAYS = 7;

/** Customers whose wallet is too low for what renews in the next week. */
function shortCustomers(customers: CompanyCustomer[], servers: CustomerVm[]) {
  const soon = dueWithin(servers, WARN_DAYS).filter((s) => s.auto_renew);
  return customers.filter((c) => {
    const need = sumMinor(
      soon.filter((s) => s.customer.id === c.id),
      (s) => s.price,
    );
    return need > toMinor(c.balance);
  });
}

const plural = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

function BusinessDashboard() {
  const { data: user } = useMe("provider");
  const { range } = usePeriod("30");
  const brand = useBrandSettings(true);
  const catalog = useCatalog();
  const balance = useBalance("provider");
  const deposits = useCustomerDeposits(true);
  const servers = useCustomerServers();
  const customers = useCustomers();
  const report = useSalesReport(range);

  const items = servers.data ?? [];
  const domain = brand.data?.domain;
  // The free `{slug}` address works as soon as the company is active; a verified domain replaces it.
  const portalHost = domain?.status === "verified" ? domain.hostname : (brand.data?.slug_host ?? null);
  const branding = brand.data?.branding;
  const waiting = deposits.data?.filter((d) => d.status === "pending") ?? [];
  const broken = items.filter((s) => s.status === "failed" || (s.status === "suspended" && !s.suspended_by_owner));
  const short = shortCustomers(customers.data ?? [], items);
  const totals = report.data?.totals;
  const profit = toMinor(totals?.profit);

  const attention: AttentionItem[] = [];
  if (waiting.length)
    attention.push({
      icon: BanknoteArrowDown,
      title: `Approve ${plural(waiting.length, "customer deposit")}`,
      text: `${formatMoney(
        sumMinor(waiting, (d) => d.amount),
        waiting[0].currency,
      )} is waiting to be added to their wallets.`,
      href: "/wallet?tab=requests",
    });
  if (broken.length)
    attention.push({
      icon: ServerOff,
      title: `${plural(broken.length, "service")} suspended or failed`,
      text: broken
        .slice(0, 3)
        .map((s) => s.hostname)
        .join(", "),
      href: broken.length === 1 ? `/services/${broken[0].id}` : "/services?show=attention",
      urgent: true,
    });
  if (short.length)
    attention.push({
      icon: UserRoundX,
      title: `${plural(short.length, "customer")} can't cover a renewal this week`,
      text: short
        .slice(0, 3)
        .map((c) => c.full_name || c.email)
        .join(", "),
      href: short.length === 1 ? `/customers/${short[0].id}` : "/customers",
    });
  if (catalog.data?.length && !catalog.data.some((p) => p.mine?.is_enabled))
    attention.push({
      icon: Package,
      title: "Choose the packages you want to sell",
      text: "Your customers see no plans until you add one.",
      href: "/packages",
    });
  if (brand.data && !branding?.logo && !branding?.portal_name)
    attention.push({
      icon: Palette,
      title: "Add your branding",
      text: "Give your portal a name, logo and colour.",
      href: "/brand",
    });
  const checking = [brand, catalog, deposits, servers, customers].some((q) => q.isPending);
  const failed = [brand, catalog, deposits, servers, customers].some((q) => q.data === undefined);

  const figure = (query: { isError: boolean }, ready: boolean, value: string) =>
    ready ? value : query.isError ? "Unavailable" : null;

  return (
    <>
      <PageHeader
        title={`${greeting()}${user ? `, ${user.full_name.split(" ")[0]}` : ""}`}
        description={portalHost ? `Your portal is live at ${portalHost}` : brand.isPending ? null : undefined}
        actions={
          <>
            {portalHost && (
              <ButtonLink
                href={portalUrl(portalHost)}
                target="_blank"
                rel="noopener noreferrer"
                prefetch={false}
                variant="outline"
              >
                Open portal <ExternalLink />
              </ButtonLink>
            )}
            <ButtonLink href="/wallet?add=1">
              <Plus /> Add funds
            </ButtonLink>
          </>
        }
      />
      <div className="space-y-5">
        {checking ? (
          <Skeleton className="h-5 w-56" />
        ) : (
          (!failed || attention.length > 0) && <AttentionList items={attention} />
        )}

        <StatStrip>
          <StatCard
            href="/sales"
            icon={TrendingUp}
            label="Profit, last 30 days"
            value={figure(report, Boolean(totals), formatMoney(profit, "BDT", { signed: true }))}
            hint={totals ? `from ${formatMoney(toMinor(totals.revenue))} in sales` : undefined}
            tone={profit < 0 ? "danger" : "neutral"}
          />
          <StatCard
            href="/wallet"
            icon={Wallet}
            label="Company wallet"
            value={figure(
              balance,
              Boolean(balance.data),
              formatMoney(toMinor(balance.data?.balance), balance.data?.currency),
            )}
            hint="Pays for your customers' servers"
          />
          <StatCard
            href="/services"
            icon={Server}
            label="Running services"
            value={figure(servers, Boolean(servers.data), String(items.filter((s) => s.status === "active").length))}
            hint={
              customers.data
                ? `${plural(customers.data.length, "customer")} on your portal`
                : customers.isPending
                  ? null
                  : undefined
            }
          />
        </StatStrip>

        {servers.isPending ? (
          <CardSkeleton chart />
        ) : !servers.data ? (
          <Card>
            <ErrorState error={servers.error} onRetry={() => servers.refetch()} />
          </Card>
        ) : !items.length ? (
          <Card>
            <EmptyState
              icon={Server}
              title="No services yet"
              description="When a customer deploys a server from your portal, it shows up here with what you earn on it."
              action={
                <ButtonLink href="/customers" variant="outline">
                  Invite a customer
                </ButtonLink>
              }
            />
          </Card>
        ) : (
          <>
            <RenewalTimeline servers={items} balance={balance.data?.balance} />
            <section aria-labelledby="latest-heading" className="overflow-hidden rounded-xl border bg-card">
              <div className="flex items-center justify-between gap-4 border-b px-4 py-3 sm:px-5">
                <h2 id="latest-heading" className="font-semibold">
                  Latest services
                </h2>
                <Link href="/services" className="text-sm font-medium text-brand-ink hover:underline">
                  See all {items.length > SHOWN && items.length}
                </Link>
              </div>
              <ServiceList
                servers={[...items].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, SHOWN)}
                label="Latest services"
              />
            </section>
          </>
        )}
      </div>
    </>
  );
}

export function ProviderDashboard() {
  const company = useCompany();
  if (company.isPending) return <PageSkeleton />;
  if (company.isError) return <ErrorState error={company.error} onRetry={() => company.refetch()} />;
  const stage = company.data?.stage ?? null;
  return stage === "active" ? <BusinessDashboard /> : <SetupView stage={stage} />;
}
