"use client";

import { StickyToolbar } from "@/components/shared/sticky-toolbar";
import { CardSkeleton, StatGridSkeleton } from "@/components/shared/loading";
import { CalendarClock, Plus, Server as ServerIcon, ServerCog, Zap } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chips } from "@/components/shared/chips";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard, StatStrip } from "@/components/shared/stat-card";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { useServers } from "./queries";
import { formatDate } from "@/lib/utils/format";
import type { ServerStatus, VirtualMachine } from "@/types/api";
import { DeployDialog } from "./deploy-dialog";
import { ServiceList } from "./service-list";
import { dueIn, isSettingUp } from "./parts";

type Show = "all" | "running" | "setting-up" | "attention" | "cancelled";

const GROUP: Record<Exclude<Show, "all">, (status: ServerStatus) => boolean> = {
  running: (s) => s === "active",
  "setting-up": isSettingUp,
  attention: (s) => s === "unpaid" || s === "suspended" || s === "failed",
  cancelled: (s) => s === "cancelled",
};

function Summary({ servers }: { servers: VirtualMachine[] }) {
  const running = servers.filter((s) => s.status === "active").length;
  const setting = servers.filter((s) => isSettingUp(s.status)).length;
  const next = servers
    .filter((s) => s.status === "active" && s.auto_renew)
    .sort((a, b) => new Date(a.next_due_at).getTime() - new Date(b.next_due_at).getTime())[0];
  return (
    <StatStrip>
      <StatCard icon={ServerIcon} label="Servers" value={String(servers.length)} hint="In your account" />
      <StatCard icon={Zap} label="Running" value={String(running)} hint="Active right now" />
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
        hint={next ? `${next.hostname} · ${formatDate(next.next_due_at, false)}` : "Nothing to renew"}
      />
    </StatStrip>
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
          <StatGridSkeleton count={4} />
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
              <Chips
                label="Filter by state"
                value={show}
                onChange={setShow}
                options={tabs.map((t) => ({ ...t, count: count(t.value) }))}
              />
            </StickyToolbar>
            {visible.length ? (
              <ServiceList servers={visible} label="Your servers" />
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
