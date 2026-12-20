"use client";

import { StatGridSkeleton, CardGridSkeleton } from "@/components/shared/loading";
import { Stagger } from "@/components/shared/motion";
import { ArrowRight, CalendarClock, Plus, Server as ServerIcon, ServerCog, Zap } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chips } from "@/components/shared/chips";
import { CopyButton } from "@/components/shared/copy-button";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { useServers } from "./queries";
import { CYCLE_UNIT } from "@/features/packages/parts";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";
import { formatPrice, toFine } from "@/lib/utils/money";
import type { ServerStatus, VirtualMachine } from "@/types/api";
import { DeployDialog } from "./deploy-dialog";
import { BuildProgress, dueIn, isSettingUp, OsIcon, ServerStatusBadge, SpecChips, STATUS } from "./parts";

type Show = "all" | "running" | "setting-up" | "attention" | "cancelled";

const GROUP: Record<Exclude<Show, "all">, (status: ServerStatus) => boolean> = {
  running: (s) => s === "active",
  "setting-up": isSettingUp,
  attention: (s) => s === "suspended" || s === "failed",
  cancelled: (s) => s === "cancelled",
};

function ServerCard({ server }: { server: VirtualMachine }) {
  const { status } = server;
  const accent =
    status === "active"
      ? "bg-success"
      : status === "suspended" || status === "failed"
        ? "bg-destructive"
        : status === "cancelled"
          ? "bg-line"
          : "bg-primary";

  return (
    <article
      aria-label={server.hostname}
      className="group relative flex flex-col overflow-hidden rounded-xl border bg-card shadow-xs lift"
    >
      <span
        aria-hidden
        className={cn("absolute inset-x-0 top-0 h-1", accent, isSettingUp(status) && "animate-pulse")}
      />
      <div className="flex-1 space-y-4 p-5">
        <div className="flex items-start gap-3">
          <OsIcon src={server.os_icon} label={server.os_label} />
          <div className="min-w-0 flex-1 space-y-1">
            <ServerStatusBadge status={status} />
            <h3 className="break-all text-lg font-semibold leading-tight tracking-tight">{server.hostname}</h3>
            <p className="truncate text-xs text-muted-foreground" title={server.os_label ?? undefined}>
              {server.name}
              {server.os_label ? ` · ${server.os_label}` : ""}
            </p>
          </div>
        </div>

        {isSettingUp(status) || status === "failed" ? (
          <div className="rounded-xl bg-muted/50 p-3.5">
            <BuildProgress status={status} />
            <p className="mt-3 text-xs text-muted-foreground">{STATUS[status].text}</p>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-muted/50 px-3.5 py-2.5 text-sm">
            <span className="text-muted-foreground">IP address</span>
            {server.ip_address ? (
              <span className="relative z-10 flex min-w-0 items-center gap-1">
                <span className="truncate font-mono text-sm font-medium">{server.ip_address}</span>
                <CopyButton value={server.ip_address} label="IP address" />
              </span>
            ) : (
              <span className="text-muted-foreground">Not assigned</span>
            )}
          </div>
        )}

        <SpecChips server={server} />

        {status === "suspended" && (
          <p role="status" className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {STATUS.suspended.text}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-3.5">
        <div className="min-w-0 text-sm">
          <p className="font-semibold tabular-nums">
            {formatPrice(toFine(server.price))}
            <span className="text-xs font-normal text-muted-foreground"> /{CYCLE_UNIT[server.cycle]}</span>
          </p>
          {status !== "failed" && (
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <CalendarClock className="size-3" aria-hidden />
              {status === "cancelled"
                ? "Will not renew"
                : isSettingUp(status)
                  ? "Billing starts now"
                  : `Renews ${dueIn(server.next_due_at)}`}
            </p>
          )}
        </div>
        <Link
          href={`/customer/servers/${server.id}`}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-primary hover:underline after:absolute after:inset-0"
          aria-label={`Open ${server.hostname}`}
        >
          Manage
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </article>
  );
}

function Summary({ servers }: { servers: VirtualMachine[] }) {
  const running = servers.filter((s) => s.status === "active").length;
  const setting = servers.filter((s) => isSettingUp(s.status)).length;
  const next = servers
    .filter((s) => s.status === "active")
    .sort((a, b) => new Date(a.next_due_at).getTime() - new Date(b.next_due_at).getTime())[0];
  return (
    <Stagger className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <StatCard icon={ServerIcon} label="Servers" value={String(servers.length)} hint="In your account" />
      <StatCard icon={Zap} label="Running" value={String(running)} hint="Online right now" tone="success" />
      <StatCard
        icon={ServerCog}
        label="Setting up"
        value={String(setting)}
        hint={setting ? "Updates by itself" : "Nothing in progress"}
        tone={setting ? "warning" : "neutral"}
      />
      <StatCard
        icon={CalendarClock}
        label="Next renewal"
        value={next ? dueIn(next.next_due_at) : "—"}
        hint={next ? `${next.hostname} · ${formatDate(next.next_due_at, false)}` : "No running servers"}
      />
    </Stagger>
  );
}

export function ServersView() {
  const servers = useServers();
  const [show, setShow] = useState<Show>("all");
  const [deploying, setDeploying] = useState(false);

  const items = servers.data ?? [];
  const count = (key: Show) => (key === "all" ? items.length : items.filter((s) => GROUP[key](s.status)).length);
  const visible = show === "all" ? items : items.filter((s) => GROUP[show](s.status));

  return (
    <>
      <PageHeader
        title="Servers"
        description="Deploy, watch and renew your VPS servers."
        actions={
          <Button onClick={() => setDeploying(true)}>
            <Plus className="size-4" /> Deploy server
          </Button>
        }
      />

      {servers.isPending ? (
        <div className="space-y-5" aria-busy="true" aria-label="Loading servers">
          <StatGridSkeleton className="grid-cols-2 gap-3 sm:gap-4" />
          <CardGridSkeleton />
        </div>
      ) : !servers.data ? (
        <Card>
          <ErrorState error={servers.error} onRetry={() => servers.refetch()} />
        </Card>
      ) : !items.length ? (
        <Card>
          <EmptyState
            icon={ServerIcon}
            title="No servers yet"
            description="Deploy your first server in under a minute: pick a plan and an operating system, and it starts building."
            action={
              <Button onClick={() => setDeploying(true)}>
                <Plus className="size-4" /> Deploy your first server
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="space-y-5">
          <Summary servers={items} />
          <Chips
            label="Show"
            value={show}
            onChange={setShow}
            options={[
              { value: "all", label: "All", count: count("all") },
              { value: "running", label: "Running", count: count("running") },
              { value: "setting-up", label: "Setting up", count: count("setting-up") },
              { value: "attention", label: "Needs attention", count: count("attention") },
              ...(count("cancelled")
                ? [{ value: "cancelled" as const, label: "Cancelled", count: count("cancelled") }]
                : []),
            ]}
          />
          {visible.length ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((server) => (
                <ServerCard key={server.id} server={server} />
              ))}
            </div>
          ) : (
            <Card>
              <EmptyState icon={ServerIcon} title="No servers here" description="Try another filter." />
            </Card>
          )}
          {servers.isError && (
            <p role="alert" className="text-center text-xs text-destructive">
              We couldn&apos;t refresh this list. Showing what we had.
            </p>
          )}
        </div>
      )}

      <DeployDialog open={deploying} onClose={() => setDeploying(false)} />
    </>
  );
}
