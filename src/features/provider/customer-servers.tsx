"use client";

import { StickyToolbar } from "@/components/shared/sticky-toolbar";
import { StatGridSkeleton, CardSkeleton } from "@/components/shared/loading";
import { AlertTriangle, Search, Server as ServerIcon, Users, Zap } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Chips } from "@/components/shared/chips";
import { TextField } from "@/components/shared/fields";
import { StatCard, StatStrip } from "@/components/shared/stat-card";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { useCustomerServers } from "./queries";
import { isSettingUp } from "@/features/servers/parts";
import { ServiceList } from "@/features/servers/service-list";
import type { ServerStatus } from "@/types/api";
import { ActiveGate } from "./active-gate";

type Show = "all" | "running" | "setting-up" | "attention" | "cancelled";

const GROUP: Record<Exclude<Show, "all">, (status: ServerStatus) => boolean> = {
  running: (s) => s === "active",
  "setting-up": isSettingUp,
  attention: (s) => s === "unpaid" || s === "suspended" || s === "failed",
  cancelled: (s) => s === "cancelled",
};

function Body() {
  const servers = useCustomerServers();
  const [show, setShow] = useState<Show>(useSearchParams().get("show") === "attention" ? "attention" : "all");
  const [search, setSearch] = useState("");
  const items = useMemo(() => servers.data ?? [], [servers.data]);

  const stats = useMemo(
    () => ({
      running: items.filter((s) => s.status === "active").length,
      customers: new Set(items.map((s) => s.customer.id)).size,
      attention: items.filter((s) => GROUP.attention(s.status)).length,
    }),
    [items],
  );

  if (servers.isPending) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Loading servers">
        <StatGridSkeleton count={4} />
        <CardSkeleton rows={5} />
      </div>
    );
  }
  if (!servers.data) {
    return (
      <Card>
        <ErrorState error={servers.error} onRetry={() => servers.refetch()} />
      </Card>
    );
  }
  if (!items.length) {
    return (
      <Card>
        <EmptyState
          icon={ServerIcon}
          title="No services yet"
          description="When your customers deploy servers from your portal, they show up here with what you earn on each."
        />
      </Card>
    );
  }

  const count = (key: Show) => (key === "all" ? items.length : items.filter((s) => GROUP[key](s.status)).length);
  const query = search.trim().toLowerCase();
  const visible = items.filter(
    (s) =>
      (show === "all" || GROUP[show](s.status)) &&
      (!query ||
        `${s.hostname} ${s.name} ${s.ip_address ?? ""} ${s.customer.full_name} ${s.customer.email}`
          .toLowerCase()
          .includes(query)),
  );

  return (
    <div className="space-y-5">
      <StatStrip>
        <StatCard icon={ServerIcon} label="Servers" value={String(items.length)} hint="Ordered by your customers" />
        <StatCard icon={Zap} label="Running" value={String(stats.running)} hint="Active right now" />
        <StatCard icon={Users} label="Customers" value={String(stats.customers)} hint="With at least one server" />
        <StatCard
          icon={AlertTriangle}
          label="Needs attention"
          value={String(stats.attention)}
          hint={stats.attention ? "Unpaid, suspended or failed" : "All good"}
          tone={stats.attention ? "danger" : "neutral"}
        />
      </StatStrip>

      <Card className="scroll-mt-16 gap-0 overflow-clip py-0">
        <StickyToolbar className="flex flex-col gap-3 rounded-t-xl p-4 lg:flex-row lg:items-center lg:justify-between">
          <Chips
            label="Filter by state"
            value={show}
            onChange={setShow}
            options={[
              { value: "all", label: "All", count: count("all") },
              { value: "running", label: "Running", count: count("running") },
              { value: "setting-up", label: "Setting up", count: count("setting-up") },
              { value: "attention", label: "Needs attention", count: count("attention") },
              { value: "cancelled", label: "Cancelled", count: count("cancelled") },
            ]}
          />
          <div className="relative lg:w-72">
            <Search
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <TextField
              type="search"
              aria-label="Search servers"
              placeholder="Hostname, customer or IP"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 pl-9"
            />
          </div>
        </StickyToolbar>
        {visible.length ? (
          <ServiceList servers={visible} label="Services your customers ordered" />
        ) : (
          <EmptyState icon={Search} title="Nothing matches" description="Try another filter or search." />
        )}
      </Card>
      {servers.isError && (
        <p role="alert" className="text-center text-xs text-destructive">
          We couldn&apos;t refresh this list. Showing what we had.
        </p>
      )}
    </div>
  );
}

export function CustomerServers() {
  return (
    <ActiveGate title="Services" description="Every server your customers ordered, and what you earn on each.">
      <Body />
    </ActiveGate>
  );
}
