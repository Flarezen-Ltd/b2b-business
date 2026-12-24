"use client";

import {
  ArrowLeft,
  CalendarClock,
  Cpu,
  Globe,
  HardDrive,
  LifeBuoy,
  MemoryStick,
  Network,
  UserRound,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type { ReactNode } from "react";
import { useBrand } from "@/components/providers/brand-provider";
import { ButtonLink } from "@/components/shared/button-link";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { CopyButton } from "@/components/shared/copy-button";
import { PageSkeleton } from "@/components/shared/loading";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { useServer, useServerRole } from "./queries";
import { CYCLE_LABEL, CYCLE_UNIT, PROCESSOR_LABEL, REGION_LABEL } from "@/features/packages/parts";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";
import { formatPrice, toFine } from "@/lib/utils/money";
import { AutoRenewToggle, DangerZone, PayOrderButton, ServerControls } from "./server-actions";
import { InvoicesCard } from "@/features/wallet/invoices-panel";
import { useCustomerInvoices, useInvoices } from "@/features/wallet/queries";
import { BuildProgress, dueIn, isSettingUp, OsIcon, ServerStatusBadge, STATUS } from "./parts";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 text-sm">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-medium">{children}</dd>
    </div>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 bg-card px-6 py-4 text-sm">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-semibold">{children}</dd>
    </div>
  );
}

function Spec({ icon: Icon, label, value }: { icon: typeof Cpu; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted/50 p-3.5">
      <Icon className="size-4 text-primary" aria-hidden />
      <p className="mt-2 text-lg font-semibold tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function ServerInvoices({ id, owner }: { id: number; owner: boolean }) {
  const own = useInvoices(owner ? "provider" : "customer", { vm: id });
  const billed = useCustomerInvoices({ vm: id }, owner);
  const query = owner && billed.isPending ? billed : billed.isError ? billed : own;
  const items = owner
    ? [...(billed.data ?? []), ...(own.data ?? [])].sort((a, b) => b.issued_at.localeCompare(a.issued_at))
    : own.data;
  return (
    <InvoicesCard
      query={query}
      items={items}
      role={owner ? "provider" : "customer"}
      showKind={owner}
      description={
        owner ? "What your customer paid, and what this server cost you." : "One for the order and each renewal."
      }
    />
  );
}

export function ServerDetail() {
  const params = useParams<{ id: string }>();
  const id = /^\d{1,18}$/.test(params.id ?? "") ? Number(params.id) : 0;
  const query = useServer(id);
  const { supportEmail } = useBrand();
  const owner = useServerRole() === "provider";

  const backLink = (href: string, label: string) => (
    <Link
      href={href}
      className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="size-4" /> {label}
    </Link>
  );
  const back = backLink("/services", "All services");

  if (!id || (query.error instanceof ApiError && query.error.status === 404)) {
    return (
      <>
        {back}
        <Card>
          <EmptyState
            icon={Network}
            title="Server not found"
            description={
              owner
                ? "It may have been removed, or it was never ordered on your portal."
                : "It may have been removed, or it belongs to another account."
            }
            action={<ButtonLink href="/services">Go to services</ButtonLink>}
          />
        </Card>
      </>
    );
  }
  if (query.isPending) return <PageSkeleton />;
  if (!query.data) {
    return (
      <>
        {back}
        <Card>
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        </Card>
      </>
    );
  }

  const server = query.data;
  const { status } = server;
  const sold = "customer" in server ? server : null;
  const mail =
    !owner && supportEmail
      ? `mailto:${supportEmail}?subject=${encodeURIComponent(`Server ${server.hostname} (#${server.id})`)}`
      : null;

  const ownerSuspended = Boolean(sold?.suspended_by_owner);
  const unpaid = status === "unpaid";
  const renews = status !== "failed" && status !== "cancelled" && !ownerSuspended;
  const statusText = ownerSuspended
    ? "You suspended this server. It is offline and will not renew."
    : owner && unpaid
      ? "Your customer's wallet did not cover this order, so nothing was charged. It starts once they pay."
      : owner && status === "suspended"
        ? "Your customer's wallet did not cover the renewal."
        : STATUS[status].text;

  return (
    <>
      {sold?.is_own ? backLink("/my-services", "My services") : back}
      <section className="relative mb-5 overflow-hidden rounded-xl border bg-card shadow-xs">
        <span
          aria-hidden
          className={cn(
            "absolute inset-x-0 top-0 h-1",
            status === "active"
              ? "bg-success"
              : unpaid
                ? "bg-warning"
                : status === "suspended" || status === "failed"
                  ? "bg-destructive"
                  : status === "cancelled"
                    ? "bg-border"
                    : "bg-primary",
            isSettingUp(status) && "animate-pulse",
          )}
        />
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-4">
            <OsIcon src={server.os_icon} label={server.os_label} className="size-16" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="break-all text-2xl font-semibold tracking-tight sm:text-3xl">{server.hostname}</h1>
                <ServerStatusBadge status={status} />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {server.name}
                {server.os_label ? ` · ${server.os_label}` : ""}
              </p>
            </div>
          </div>
          <p role="status" className="mt-4 text-sm text-muted-foreground">
            {statusText}
          </p>
          {(isSettingUp(status) || status === "failed") && (
            <div className="mx-auto mt-6 max-w-xl">
              <BuildProgress status={status} />
            </div>
          )}
        </div>
        <dl className="grid grid-cols-2 gap-px border-t border-border bg-border lg:grid-cols-4">
          <Fact label="IP address">
            {server.ip_address ? (
              <span className="inline-flex items-center gap-1">
                <span className="font-mono">{server.ip_address}</span>
                <CopyButton value={server.ip_address} label="IP address" />
              </span>
            ) : (
              <span className="text-muted-foreground">{isSettingUp(status) ? "Assigned soon" : "—"}</span>
            )}
          </Fact>
          <Fact label="Location">
            <span className="inline-flex items-center gap-1.5">
              <Globe className="size-3.5 text-muted-foreground" aria-hidden />
              {REGION_LABEL[server.region] ?? server.region}
            </span>
          </Fact>
          <Fact label="Price">
            <span className="tabular-nums">
              {formatPrice(toFine(server.price))}
              <span className="text-xs font-normal text-muted-foreground"> /{CYCLE_UNIT[server.cycle]}</span>
            </span>
          </Fact>
          <Fact label={status === "suspended" && !ownerSuspended ? "Renewal was due" : "Next renewal"}>
            {unpaid ? (
              <span className="text-muted-foreground">Starts once paid</span>
            ) : renews ? (
              <span className="block">
                {formatDate(server.next_due_at, false)}
                <span className="block text-xs font-normal text-muted-foreground">{dueIn(server.next_due_at)}</span>
              </span>
            ) : (
              <span className="text-muted-foreground">Does not renew</span>
            )}
          </Fact>
        </dl>
      </section>

      {!owner && unpaid && (
        <Card className="mb-5 border-warning/40">
          <CardContent className="flex flex-wrap items-center gap-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-warning/10 text-warning">
              <Wallet className="size-4" />
            </span>
            <p className="min-w-48 flex-1 text-sm">
              {`Pay ${formatPrice(toFine(server.price))} from your wallet to start this server. `}
              {server.auto_renew
                ? "It also starts by itself once your balance covers it."
                : "Auto-renew is off, so it will not start by itself."}
            </p>
            <ButtonLink href="/wallet" variant="outline">
              Add funds
            </ButtonLink>
            <PayOrderButton server={server} />
          </CardContent>
        </Card>
      )}

      {!owner && (status === "suspended" || status === "failed") && (
        <Card className="mb-5 border-destructive/40">
          <CardContent className="flex flex-wrap items-center gap-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-destructive/10 text-destructive">
              {status === "suspended" ? <Wallet className="size-4" /> : <LifeBuoy className="size-4" />}
            </span>
            <p className="min-w-48 flex-1 text-sm">
              {status === "suspended"
                ? `Add at least ${formatPrice(toFine(server.price))} to your wallet. The server comes back once the renewal is paid.`
                : "Tell our team the server number and we will look into it."}
            </p>
            {status === "suspended" ? (
              <ButtonLink href="/wallet">Add funds</ButtonLink>
            ) : (
              mail && <ButtonLink href={mail}>Contact support</ButtonLink>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="min-w-0 space-y-5">
          <ServerControls server={server} />

          <Card>
            <CardHeader>
              <CardTitle>Resources</CardTitle>
              <CardDescription>{`${PROCESSOR_LABEL[server.processor] ?? server.processor} processor`}</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Spec icon={Cpu} label="vCPU" value={String(server.vcpu)} />
              <Spec icon={MemoryStick} label="Memory" value={`${server.memory_gb} GB`} />
              <Spec icon={HardDrive} label="NVMe storage" value={`${server.storage_gb} GB`} />
              <Spec icon={Network} label="Transfer" value={`${server.bandwidth_gb.toLocaleString("en-IN")} GB`} />
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0 space-y-5">
          {sold?.is_own && (
            <Card>
              <CardHeader>
                <CardTitle>Owner</CardTitle>
              </CardHeader>
              <CardContent className="flex items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/12 text-primary">
                  <UserRound className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">Your own service</p>
                  <p className="text-xs text-muted-foreground">Billed to your MetroVPS wallet, at cost.</p>
                </div>
              </CardContent>
            </Card>
          )}
          {sold && !sold.is_own && (
            <Card>
              <CardHeader>
                <CardTitle>Customer</CardTitle>
              </CardHeader>
              <CardContent className="flex items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/12 text-primary">
                  <UserRound className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/customers/${sold.customer.id}`}
                    className="block truncate font-medium transition-colors hover:text-primary"
                  >
                    {sold.customer.full_name || sold.customer.email}
                  </Link>
                  <a
                    href={`mailto:${sold.customer.email}`}
                    className="block break-all text-xs text-muted-foreground transition-colors hover:text-primary"
                  >
                    {sold.customer.email}
                  </a>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Billing</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-border">
                <Row label="Price">
                  <span className="tabular-nums">
                    {formatPrice(toFine(server.price))}
                    <span className="text-xs font-normal text-muted-foreground"> /{CYCLE_UNIT[server.cycle]}</span>
                  </span>
                </Row>
                {sold && !sold.is_own && (
                  <>
                    <Row label="Your cost">
                      <span className="tabular-nums">{formatPrice(toFine(sold.cost))}</span>
                    </Row>
                    <Row label="Your margin">
                      <span
                        className={cn(
                          "tabular-nums",
                          toFine(sold.price) > toFine(sold.cost) ? "text-success" : "text-destructive",
                        )}
                      >
                        {formatPrice(toFine(sold.price) - toFine(sold.cost), { signed: true })}
                      </span>
                    </Row>
                  </>
                )}
                <Row label="Billing cycle">{CYCLE_LABEL[server.cycle] ?? server.cycle}</Row>
                {renews && (status === "active" || status === "suspended" || unpaid) && (
                  <AutoRenewToggle server={server} />
                )}
              </dl>
              <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
                <CalendarClock className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                {ownerSuspended
                  ? "It no longer renews, so your customer is not charged again."
                  : !server.auto_renew
                    ? "Auto-renewal is off, so it is suspended at its due date without a charge."
                    : owner
                      ? "It renews from your customer's wallet at this price. If their balance runs short, it is suspended."
                      : "It renews from your wallet at this price. Keep enough balance so it doesn't get suspended."}
              </p>
            </CardContent>
          </Card>

          {status !== "failed" && !unpaid && <ServerInvoices id={server.id} owner={owner} />}

          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-border">
                <Row label="Hostname">
                  <span className="inline-flex items-center gap-1">
                    <span className="break-all font-mono">{server.hostname}</span>
                    <CopyButton value={server.hostname} label="hostname" />
                  </span>
                </Row>
                <Row label="Operating system">{server.os_label ?? "—"}</Row>
                <Row label="Ordered">{formatDate(server.created_at)}</Row>
                <Row label="Ready since">
                  {server.provisioned_at ? (
                    formatDate(server.provisioned_at)
                  ) : (
                    <span className="text-muted-foreground">Not yet</span>
                  )}
                </Row>
                <Row label="Server number">
                  <span className="font-mono">#{server.id}</span>
                </Row>
              </dl>
            </CardContent>
          </Card>

          {mail && status !== "failed" && (
            <Card>
              <CardContent className="flex items-center gap-3">
                <LifeBuoy className="size-5 shrink-0 text-primary" />
                <p className="text-sm text-muted-foreground">
                  Need a change or a hand?{" "}
                  <a href={mail} className="font-semibold text-primary hover:underline">
                    Email support
                  </a>
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {(status === "active" || status === "suspended" || unpaid) && (
        <div className="mt-8">
          <DangerZone server={server} />
        </div>
      )}
    </>
  );
}
