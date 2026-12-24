"use client";

import { StickyToolbar } from "@/components/shared/sticky-toolbar";
import { StatGridSkeleton, CardSkeleton } from "@/components/shared/loading";
import { Stagger } from "@/components/shared/motion";
import { AlertTriangle, CalendarClock, Rocket, Search, Server as ServerIcon, Users, Zap } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chips } from "@/components/shared/chips";
import { CopyButton } from "@/components/shared/copy-button";
import { TextField } from "@/components/shared/fields";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { useCustomerServers } from "./queries";
import { CYCLE_UNIT } from "@/features/packages/parts";
import { dueIn, isSettingUp, OsIcon, ServerStatusBadge } from "@/features/servers/parts";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";
import { formatPrice, toFine } from "@/lib/utils/money";
import type { CustomerVm, ServerStatus } from "@/types/api";
import { ActiveGate } from "./active-gate";
import { OrderForCustomerButton } from "./order-for-customer-button";
import { OrderServiceDialog } from "./order-service-dialog";

type Show = "all" | "running" | "setting-up" | "attention" | "cancelled";

const GROUP: Record<Exclude<Show, "all">, (status: ServerStatus) => boolean> = {
  running: (s) => s === "active",
  "setting-up": isSettingUp,
  attention: (s) => s === "unpaid" || s === "suspended" || s === "failed",
  cancelled: (s) => s === "cancelled",
};

function Margin({ server }: { server: CustomerVm }) {
  const margin = toFine(server.price) - toFine(server.cost);
  return (
    <span
      className={cn(
        "text-xs font-semibold tabular-nums",
        margin < 0 ? "text-destructive" : margin > 0 ? "text-success" : "text-muted-foreground",
      )}
      title="What the customer pays minus what you pay MetroVPS, per cycle"
    >
      {formatPrice(margin, { signed: true })}
    </span>
  );
}

function Row({ server, own }: { server: CustomerVm; own: boolean }) {
  const { status } = server;
  return (
    <tr className="relative border-t border-border transition-colors hover:bg-muted/40">
      <td className="px-4 py-3.5">
        <div className="flex items-center gap-3">
          <OsIcon src={server.os_icon} label={server.os_label} className="size-10" />
          <div className="min-w-0">
            <Link
              href={`/services/${server.id}`}
              className="break-all font-medium leading-tight transition-colors after:absolute after:inset-0 hover:text-primary"
            >
              {server.hostname}
            </Link>
            <p className="truncate text-xs text-muted-foreground">
              {server.name} · {server.vcpu} vCPU · {server.memory_gb} GB · {server.storage_gb} GB
            </p>
          </div>
        </div>
      </td>
      {!own && (
        <td className="px-4 py-3.5">
          <p className="font-medium leading-tight">{server.customer.full_name}</p>
          <a
            href={`mailto:${server.customer.email}`}
            className="relative z-10 break-all text-xs text-muted-foreground transition-colors hover:text-primary"
          >
            {server.customer.email}
          </a>
        </td>
      )}
      <td className="px-4 py-3.5">
        <ServerStatusBadge status={status} />
        {server.suspended_by_owner && <p className="mt-1 text-xs text-muted-foreground">By you</p>}
      </td>
      <td className="px-4 py-3.5">
        {server.ip_address ? (
          <span className="relative z-10 inline-flex items-center gap-1">
            <span className="font-mono text-xs">{server.ip_address}</span>
            <CopyButton value={server.ip_address} label="IP address" />
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </td>
      <td className="px-4 py-3.5 text-right tabular-nums">
        <p className="font-semibold">
          {formatPrice(toFine(server.price))}
          <span className="text-xs font-normal text-muted-foreground"> /{CYCLE_UNIT[server.cycle]}</span>
        </p>
        {!own && (
          <>
            <p className="text-xs text-muted-foreground">Cost {formatPrice(toFine(server.cost))}</p>
            <Margin server={server} />
          </>
        )}
      </td>
      <td className="px-4 py-3.5 text-right text-xs">
        {status === "cancelled" || status === "failed" || server.suspended_by_owner ? (
          <span className="text-muted-foreground">—</span>
        ) : (
          <>
            <p className="font-medium">{formatDate(server.next_due_at, false)}</p>
            <p className="inline-flex items-center gap-1 text-muted-foreground">
              <CalendarClock className="size-3" aria-hidden /> {dueIn(server.next_due_at)}
            </p>
          </>
        )}
      </td>
    </tr>
  );
}

/** Customers' services, or the owner's own (`own`); both come from one list. */
function Body({ own }: { own: boolean }) {
  const servers = useCustomerServers();
  const [show, setShow] = useState<Show>("all");
  const [search, setSearch] = useState("");
  const items = useMemo(() => (servers.data ?? []).filter((s) => s.is_own === own), [servers.data, own]);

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
        <StatGridSkeleton className="grid-cols-2 gap-3 sm:gap-4" />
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
          title={own ? "No services of your own yet" : "No services yet"}
          description={
            own
              ? "Order one for yourself at cost. It is paid from your MetroVPS wallet."
              : "When your customers deploy servers from your portal, they show up here with what you earn on each."
          }
          action={own ? <OrderForMyself /> : undefined}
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
        `${s.hostname} ${s.name} ${s.ip_address ?? ""} ${own ? "" : `${s.customer.full_name} ${s.customer.email}`}`
          .toLowerCase()
          .includes(query)),
  );

  return (
    <div className="space-y-5">
      <Stagger className={cn("grid grid-cols-2 gap-3 sm:gap-4", own ? "xl:grid-cols-3" : "xl:grid-cols-4")}>
        <StatCard
          icon={ServerIcon}
          label="Servers"
          value={String(items.length)}
          hint={own ? "Ordered by you, at cost" : "Ordered by your customers"}
        />
        <StatCard icon={Zap} label="Running" value={String(stats.running)} hint="Up and running now" tone="success" />
        {!own && (
          <StatCard icon={Users} label="Customers" value={String(stats.customers)} hint="With at least one server" />
        )}
        <StatCard
          icon={AlertTriangle}
          label="Needs attention"
          value={String(stats.attention)}
          hint={stats.attention ? "Suspended or failed" : "All good"}
          tone={stats.attention ? "danger" : "neutral"}
        />
      </Stagger>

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
              placeholder={own ? "Hostname or IP" : "Hostname, customer or IP"}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 pl-9"
            />
          </div>
        </StickyToolbar>
        {visible.length ? (
          <div className="overflow-x-auto">
            <table className={cn("w-full text-left text-sm", own ? "min-w-[44rem]" : "min-w-[56rem]")}>
              <caption className="sr-only">
                {own ? "Your own servers" : "Servers ordered by your customers"}, newest first
              </caption>
              <thead className="text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Server
                  </th>
                  {!own && (
                    <th scope="col" className="px-4 py-3 font-medium">
                      Customer
                    </th>
                  )}
                  <th scope="col" className="px-4 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    IP address
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    {own ? "Price (your cost)" : "Price · cost · margin"}
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Renewal
                  </th>
                </tr>
              </thead>
              <tbody className="">
                {visible.map((server) => (
                  <Row key={server.id} server={server} own={own} />
                ))}
              </tbody>
            </table>
          </div>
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

function OrderForMyself() {
  const [ordering, setOrdering] = useState(false);
  return (
    <>
      <Button onClick={() => setOrdering(true)}>
        <Rocket className="size-4" />
        Order for myself
      </Button>
      {ordering && <OrderServiceDialog customer={null} open onClose={() => setOrdering(false)} />}
    </>
  );
}

export function CustomerServers() {
  return (
    <ActiveGate
      title="Services"
      description="Every server your customers ordered, and what you earn on each."
      actions={<OrderForCustomerButton />}
    >
      <Body own={false} />
    </ActiveGate>
  );
}

export function MyServices() {
  return (
    <ActiveGate
      title="My services"
      description="Servers you ordered for yourself, at your cost and paid from your MetroVPS wallet."
      actions={<OrderForMyself />}
    >
      <Body own />
    </ActiveGate>
  );
}
