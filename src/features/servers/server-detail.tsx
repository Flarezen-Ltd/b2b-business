"use client";

import { ArrowLeft, CalendarClock, Cpu, Globe, HardDrive, LifeBuoy, MemoryStick, Network, Wallet } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type { ReactNode } from "react";
import { useBrand } from "@/components/providers/brand-provider";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { PageSkeleton } from "@/components/ui/spinner";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { useServer } from "@/hooks/queries";
import { CYCLE_LABEL, CYCLE_UNIT, PROCESSOR_LABEL, REGION_LABEL } from "@/features/packages/parts";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";
import { formatPrice, toFine } from "@/lib/utils/money";
import { ServerActions } from "./server-actions";
import { BuildProgress, dueIn, isSettingUp, OsIcon, ServerStatusBadge, STATUS } from "./parts";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 text-sm">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 text-right font-medium">{children}</dd>
    </div>
  );
}

function Spec({ icon: Icon, label, value }: { icon: typeof Cpu; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-surface-2/50 p-3.5">
      <Icon className="size-4 text-brand-ink" aria-hidden />
      <p className="mt-2 font-display text-lg font-semibold tabular-nums">{value}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}

export function ServerDetail() {
  const params = useParams<{ id: string }>();
  const id = /^\d{1,18}$/.test(params.id ?? "") ? Number(params.id) : 0;
  const query = useServer(id);
  const { supportEmail } = useBrand();

  const back = (
    <Link
      href="/customer/servers"
      className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-fg"
    >
      <ArrowLeft className="size-4" /> All servers
    </Link>
  );

  if (!id || (query.error instanceof ApiError && query.error.status === 404)) {
    return (
      <>
        {back}
        <Card>
          <EmptyState
            icon={Network}
            title="Server not found"
            description="It may have been removed, or it belongs to another account."
            action={<ButtonLink href="/customer/servers">Go to servers</ButtonLink>}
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
  const mail = supportEmail
    ? `mailto:${supportEmail}?subject=${encodeURIComponent(`Server ${server.hostname} (#${server.id})`)}`
    : null;

  return (
    <>
      {back}
      <section className="relative mb-5 overflow-hidden rounded-3xl border border-line bg-surface p-6 shadow-card spotlight sm:p-8">
        <div aria-hidden className="pointer-events-none absolute inset-0 grid-bg opacity-60" />
        <span
          aria-hidden
          className={cn(
            "absolute inset-x-0 top-0 h-1",
            status === "active"
              ? "bg-success"
              : status === "suspended" || status === "failed"
                ? "bg-danger"
                : status === "cancelled"
                  ? "bg-line"
                  : "bg-brand-gradient",
            isSettingUp(status) && "animate-pulse",
          )}
        />
        <div className="relative flex flex-wrap items-center gap-4">
          <OsIcon src={server.os_icon} label={server.os_label} className="size-16" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="break-all font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                {server.hostname}
              </h1>
              <ServerStatusBadge status={status} />
            </div>
            <p className="mt-1 text-sm text-muted">
              {server.name}
              {server.os_label ? ` · ${server.os_label}` : ""}
            </p>
          </div>
        </div>
        <p role="status" className="relative mt-5 text-sm text-muted">
          {STATUS[status].text}
        </p>
        {(isSettingUp(status) || status === "failed") && (
          <div className="relative mx-auto mt-6 max-w-xl">
            <BuildProgress status={status} />
          </div>
        )}
      </section>

      {(status === "suspended" || status === "failed") && (
        <Card className="mb-5 border-danger/40">
          <CardBody className="flex flex-wrap items-center gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-danger/10 text-danger">
              {status === "suspended" ? <Wallet className="size-5" /> : <LifeBuoy className="size-5" />}
            </span>
            <p className="min-w-48 flex-1 text-sm">
              {status === "suspended"
                ? `Add at least ${formatPrice(toFine(server.price))} to your wallet. The server comes back once the renewal is paid.`
                : "Tell our team the server number and we will look into it."}
            </p>
            {status === "suspended" ? (
              <ButtonLink href="/customer/wallet">Add funds</ButtonLink>
            ) : (
              mail && <ButtonLink href={mail}>Contact support</ButtonLink>
            )}
          </CardBody>
        </Card>
      )}

      <ServerActions server={server} />

      <div className="grid items-start gap-5 reveal lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5">
          <Card>
            <CardHeader title="Connection" description="Where your server lives on the internet." />
            <CardBody>
              <dl className="divide-y divide-line">
                <Row label="IP address">
                  {server.ip_address ? (
                    <span className="inline-flex items-center gap-1">
                      <span className="font-mono">{server.ip_address}</span>
                      <CopyButton value={server.ip_address} label="IP address" />
                    </span>
                  ) : (
                    <span className="font-normal text-muted">
                      {isSettingUp(status) ? "Assigned when it is ready" : "—"}
                    </span>
                  )}
                </Row>
                <Row label="Hostname">
                  <span className="inline-flex items-center gap-1">
                    <span className="break-all font-mono">{server.hostname}</span>
                    <CopyButton value={server.hostname} label="hostname" />
                  </span>
                </Row>
                <Row label="Operating system">{server.os_label ?? "—"}</Row>
                <Row label="Location">
                  <span className="inline-flex items-center gap-1.5">
                    <Globe className="size-3.5 text-muted" aria-hidden />
                    {REGION_LABEL[server.region] ?? server.region}
                  </span>
                </Row>
              </dl>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Resources"
              description={`${PROCESSOR_LABEL[server.processor] ?? server.processor} processor`}
            />
            <CardBody className="grid grid-cols-2 gap-3 stagger sm:grid-cols-4">
              <Spec icon={Cpu} label="vCPU" value={String(server.vcpu)} />
              <Spec icon={MemoryStick} label="Memory" value={`${server.memory_gb} GB`} />
              <Spec icon={HardDrive} label="NVMe storage" value={`${server.storage_gb} GB`} />
              <Spec icon={Network} label="Transfer" value={`${server.bandwidth_gb.toLocaleString("en-IN")} GB`} />
            </CardBody>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Billing" />
            <CardBody>
              <dl className="divide-y divide-line">
                <Row label="Price">
                  <span className="font-display text-lg font-semibold tabular-nums">
                    {formatPrice(toFine(server.price))}
                    <span className="text-xs font-normal text-muted"> /{CYCLE_UNIT[server.cycle]}</span>
                  </span>
                </Row>
                <Row label="Billing cycle">{CYCLE_LABEL[server.cycle] ?? server.cycle}</Row>
                {status !== "failed" && status !== "cancelled" && (
                  <Row label={status === "suspended" ? "Renewal was due" : "Next renewal"}>
                    <span className="block">{formatDate(server.next_due_at, false)}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-normal text-muted">
                      <CalendarClock className="size-3" aria-hidden /> {dueIn(server.next_due_at)}
                    </span>
                  </Row>
                )}
              </dl>
              <p className="mt-3 text-xs text-muted">
                It renews from your wallet at this price. Keep enough balance so it doesn&apos;t get suspended.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Timeline" />
            <CardBody>
              <dl className="divide-y divide-line">
                <Row label="Ordered">{formatDate(server.created_at)}</Row>
                <Row label="Ready since">
                  {server.provisioned_at ? (
                    formatDate(server.provisioned_at)
                  ) : (
                    <span className="text-muted">Not yet</span>
                  )}
                </Row>
                <Row label="Server number">
                  <span className="font-mono">#{server.id}</span>
                </Row>
              </dl>
            </CardBody>
          </Card>

          {mail && status !== "failed" && (
            <Card>
              <CardBody className="flex items-center gap-3">
                <LifeBuoy className="size-5 shrink-0 text-brand-ink" />
                <p className="text-sm text-muted">
                  Need a change or a hand?{" "}
                  <a href={mail} className="font-semibold text-brand-ink hover:underline">
                    Email support
                  </a>
                </p>
              </CardBody>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
