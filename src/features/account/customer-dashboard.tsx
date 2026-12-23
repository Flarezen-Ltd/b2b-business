"use client";

import { CalendarClock, MailWarning, Plus, Server, ServerOff, Wallet } from "lucide-react";
import Link from "next/link";
import { useBrand } from "@/components/providers/brand-provider";
import { AttentionList, type AttentionItem } from "@/components/shared/attention-list";
import { ButtonLink } from "@/components/shared/button-link";
import { CardSkeleton } from "@/components/shared/loading";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard, StatStrip } from "@/components/shared/stat-card";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { statusInfo } from "@/features/servers/parts";
import { useServers } from "@/features/servers/queries";
import { dueWithin, RenewalTimeline } from "@/features/servers/renewals";
import { ServiceList } from "@/features/servers/service-list";
import { useBalance } from "@/features/wallet/queries";
import { greeting } from "@/lib/utils/greeting";
import { formatMoney, sumMinor, toMinor } from "@/lib/utils/money";
import { useMe } from "./queries";

const SHOWN = 5;
const BROKEN = new Set(["unpaid", "suspended", "failed"]);

export function CustomerDashboard() {
  const { data: user } = useMe("customer");
  const servers = useServers();
  const balance = useBalance("customer");
  const { supportEmail } = useBrand();

  const items = servers.data ?? [];
  const live = items.filter((s) => s.status !== "cancelled");
  const renewing = dueWithin(items).filter((s) => s.auto_renew);

  const attention: AttentionItem[] = [
    ...items
      .filter((s) => BROKEN.has(s.status))
      .map((s) => ({
        icon: ServerOff,
        title: `${s.hostname}: ${statusInfo(s.status).label.toLowerCase()}`,
        text: "Open it to see what to do.",
        href: `/services/${s.id}`,
        urgent: s.status !== "unpaid",
      })),
    ...(user && !(user.phone_verified_at && user.email_verified_at)
      ? [
          {
            icon: MailWarning,
            title: `Verify your ${[!user.phone_verified_at && "phone", !user.email_verified_at && "email"].filter(Boolean).join(" and ")}`,
            text: "So we can reach you about renewals and sign-ins.",
            href: "/account",
          },
        ]
      : []),
  ];

  return (
    <>
      <PageHeader
        title={`${greeting()}${user ? `, ${user.full_name.split(" ")[0]}` : ""}`}
        actions={
          <>
            <ButtonLink href="/wallet?add=1" variant="outline">
              Add funds
            </ButtonLink>
            <ButtonLink href="/packages">
              <Plus /> Deploy server
            </ButtonLink>
          </>
        }
      />
      <div className="space-y-5">
        {servers.isPending ? (
          <Skeleton className="h-5 w-56" />
        ) : (
          servers.data && user && <AttentionList items={attention} />
        )}

        <StatStrip>
          <StatCard
            href="/wallet"
            icon={Wallet}
            label="Wallet"
            value={
              balance.data
                ? formatMoney(toMinor(balance.data.balance), balance.data.currency)
                : balance.isError
                  ? "Unavailable"
                  : null
            }
            hint="Pays for new servers and renewals"
          />
          <StatCard
            icon={CalendarClock}
            label="Due in 30 days"
            value={
              servers.data ? formatMoney(sumMinor(renewing, (s) => s.price)) : servers.isError ? "Unavailable" : null
            }
            hint={`${renewing.length} renewal${renewing.length === 1 ? "" : "s"}`}
          />
          <StatCard
            href="/services"
            icon={Server}
            label="Running"
            value={
              servers.data
                ? String(items.filter((s) => s.status === "active").length)
                : servers.isError
                  ? "Unavailable"
                  : null
            }
            hint={`of ${live.length} server${live.length === 1 ? "" : "s"}`}
          />
        </StatStrip>

        {servers.isPending ? (
          <CardSkeleton rows={3} />
        ) : !servers.data ? (
          <Card>
            <ErrorState error={servers.error} onRetry={() => servers.refetch()} />
          </Card>
        ) : !live.length ? (
          <Card>
            <EmptyState
              icon={Server}
              title="Deploy your first server"
              description="Pick a plan and an operating system. It is paid from your wallet and ready in a few minutes."
              action={<ButtonLink href="/packages">Choose a plan</ButtonLink>}
            />
          </Card>
        ) : (
          <>
            <section aria-labelledby="services-heading" className="overflow-hidden rounded-xl border bg-card">
              <div className="flex items-center justify-between gap-4 border-b px-4 py-3 sm:px-5">
                <h2 id="services-heading" className="font-semibold">
                  Your servers
                </h2>
                <Link href="/services" className="text-sm font-medium text-brand-ink hover:underline">
                  {live.length > SHOWN ? `See all ${live.length}` : "Manage"}
                </Link>
              </div>
              <ServiceList servers={live.slice(0, SHOWN)} label="Your servers" />
            </section>
            <RenewalTimeline servers={items} balance={balance.data?.balance} />
          </>
        )}

        {supportEmail && (
          <p className="text-sm break-words text-muted-foreground">
            Need a hand? Email{" "}
            <a href={`mailto:${supportEmail}`} className="font-medium text-brand-ink hover:underline">
              {supportEmail}
            </a>
          </p>
        )}
      </div>
    </>
  );
}
