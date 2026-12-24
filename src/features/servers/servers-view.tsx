"use client";

import { StickyToolbar } from "@/components/shared/sticky-toolbar";
import { CardSkeleton, StatGridSkeleton } from "@/components/shared/loading";
import { Stagger } from "@/components/shared/motion";
import { CalendarClock, ChevronRight, Plus, Server as ServerIcon, ServerCog, Zap } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CopyButton } from "@/components/shared/copy-button";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { useServers } from "./queries";
import { CYCLE_UNIT } from "@/features/packages/parts";
import { formatDate } from "@/lib/utils/format";
import { formatPrice, toFine } from "@/lib/utils/money";
import type { ServerStatus, VirtualMachine } from "@/types/api";
import { DeployDialog } from "./deploy-dialog";
import { dueIn, isSettingUp, OsIcon, STATUS } from "./parts";
import type { Tone } from "@/components/shared/status-badge";
import { cn } from "@/lib/utils/cn";

type Show = "all" | "running" | "setting-up" | "attention" | "cancelled";

const GROUP: Record<Exclude<Show, "all">, (status: ServerStatus) => boolean> = {
  running: (s) => s === "active",
  "setting-up": isSettingUp,
  attention: (s) => s === "unpaid" || s === "suspended" || s === "failed",
  cancelled: (s) => s === "cancelled",
};

const DOT: Record<Tone, string> = {
  neutral: "bg-muted-foreground/50",
  brand: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-destructive",
};

const NOTE: Partial<Record<ServerStatus, string>> = {
  pending: "Step 1 of 3 · In the queue",
  provisioning: "Step 2 of 3 · Building",
  unpaid: "Add funds to start it",
  suspended: "Add funds to resume",
  failed: "Contact support",
};

function ServerRow({ server }: { server: VirtualMachine }) {
  const { status } = server;

  return (
    <TableRow className="group relative cursor-pointer">
      <TableCell className="py-3 pl-4">
        <div className="flex items-center gap-3">
          <OsIcon src={server.os_icon} label={server.os_label} className="size-9" />
          <div className="min-w-0">
            <Link
              href={`/services/${server.id}`}
              className="font-medium outline-none after:absolute after:inset-0 focus-visible:underline"
            >
              {server.hostname}
            </Link>
            <p className="max-w-64 truncate text-xs text-muted-foreground" title={server.os_label ?? undefined}>
              {server.name}
              {server.os_label ? ` · ${server.os_label}` : ""}
            </p>
          </div>
        </div>
      </TableCell>
      <TableCell className="min-w-40">
        <span className="flex items-center gap-2 text-sm font-medium">
          <span className="relative flex size-2" aria-hidden>
            {(status === "active" || isSettingUp(status)) && (
              <span
                className={cn(
                  "absolute inline-flex size-full animate-ping rounded-full opacity-60 motion-reduce:animate-none",
                  DOT[STATUS[status].tone],
                )}
              />
            )}
            <span className={cn("relative inline-flex size-2 rounded-full", DOT[STATUS[status].tone])} />
          </span>
          {STATUS[status].label}
        </span>
        {NOTE[status] && <p className="mt-0.5 pl-4 text-xs text-muted-foreground">{NOTE[status]}</p>}
      </TableCell>
      <TableCell>
        {server.ip_address ? (
          <span className="relative z-10 inline-flex items-center gap-1">
            <span className="font-mono text-sm">{server.ip_address}</span>
            <CopyButton value={server.ip_address} label="IP address" />
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </TableCell>
      <TableCell className="text-muted-foreground">
        {server.vcpu} vCPU · {server.memory_gb} GB · {server.storage_gb} GB
      </TableCell>
      <TableCell className="text-right">
        <p className="font-medium tabular-nums">
          {formatPrice(toFine(server.price))}
          <span className="text-xs font-normal text-muted-foreground">/{CYCLE_UNIT[server.cycle]}</span>
        </p>
        {status !== "failed" && (
          <p className="text-xs text-muted-foreground">
            {status === "cancelled"
              ? "Will not renew"
              : isSettingUp(status)
                ? "Billing starts now"
                : `Renews ${dueIn(server.next_due_at)}`}
          </p>
        )}
      </TableCell>
      <TableCell className="w-10 pr-4">
        <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
      </TableCell>
    </TableRow>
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
      <StatCard icon={Zap} label="Running" value={String(running)} hint="Up and running now" tone="success" />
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
  const tabs: { value: Show; label: string }[] = [
    { value: "all", label: "All" },
    { value: "running", label: "Running" },
    { value: "setting-up", label: "Setting up" },
    { value: "attention", label: "Needs attention" },
    ...(count("cancelled") ? [{ value: "cancelled" as const, label: "Cancelled" }] : []),
  ];

  return (
    <>
      <PageHeader
        title="Services"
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
          <CardSkeleton rows={4} />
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
          <Card className="scroll-mt-16 gap-0 overflow-clip py-0">
            <StickyToolbar className="rounded-t-xl p-4">
              <Tabs value={show} onValueChange={(v) => setShow(v as Show)}>
                <TabsList className="max-w-full justify-start overflow-x-auto">
                  {tabs.map((t) => (
                    <TabsTrigger key={t.value} value={t.value}>
                      {t.label}
                      <span className="ml-1 rounded-full bg-muted px-1.5 text-xs text-muted-foreground tabular-nums">
                        {count(t.value)}
                      </span>
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </StickyToolbar>
            {visible.length ? (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-4">Server</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>IP address</TableHead>
                    <TableHead>Specs</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="pr-4">
                      <span className="sr-only">Open</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((server) => (
                    <ServerRow key={server.id} server={server} />
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyState icon={ServerIcon} title="No servers here" description="Try another filter." />
            )}
          </Card>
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
