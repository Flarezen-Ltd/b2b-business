"use client";

import { StickyToolbar } from "@/components/shared/sticky-toolbar";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  CircleStop,
  Cpu,
  HardDrive,
  MemoryStick,
  Flame,
  Lock,
  MoreHorizontal,
  Package,
  Pencil,
  Plus,
  Search,
  Store,
  TriangleAlert,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import { ButtonLink } from "@/components/shared/button-link";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { CardGridSkeleton, PageSkeleton, StatGridSkeleton } from "@/components/shared/loading";
import { Stagger } from "@/components/shared/motion";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { ToneBadge, type Tone } from "@/components/shared/status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAppMutation } from "@/hooks/use-app-mutation";
import { useCompany } from "@/features/provider/queries";
import { packageApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/api/keys";
import { cn } from "@/lib/utils/cn";
import { formatPrice, toFine } from "@/lib/utils/money";
import { CYCLES } from "@/lib/validation";
import type { CatalogPackage } from "@/types/api";
import { formatPercent } from "./discount-card";
import { PackageDialog } from "./package-dialog";
import { CYCLE_UNIT, CycleSwitch, NoMatches, PackageFilters, PackageTags, usePackageFilter, type Cycle } from "./parts";
import { useCatalog } from "./queries";

type Show = "all" | "selling" | "hidden" | "new";

const stateOf = (p: CatalogPackage): Exclude<Show, "all"> =>
  !p.mine ? "new" : p.mine.is_enabled ? "selling" : "hidden";

/** True if any offered cycle is priced below what MetroVPS charges. */
const atLoss = (p: CatalogPackage) =>
  Boolean(p.mine?.is_enabled) &&
  CYCLES.some((cycle) => {
    const price = p.mine![`price_${cycle}`];
    return price !== null && p.cost[cycle] !== null && toFine(price) < toFine(p.cost[cycle]);
  });

const STATUS: Record<Exclude<Show, "all">, { label: string; tone: Tone }> = {
  selling: { label: "Selling", tone: "success" },
  hidden: { label: "Stopped", tone: "neutral" },
  new: { label: "Not added", tone: "brand" },
};

function PackageCard({
  item,
  cycle,
  onEdit,
  onStop,
}: {
  item: CatalogPackage;
  cycle: Cycle;
  onEdit: () => void;
  onStop: () => void;
}) {
  const state = stateOf(item);
  const title = item.mine?.name ?? item.name;
  const list = item[`price_${cycle}`];
  const cost = item.cost[cycle];
  const mine = item.mine?.[`price_${cycle}`] ?? null;
  const margin = mine !== null && cost !== null ? toFine(mine) - toFine(cost) : null;
  const specs = [
    { icon: Cpu, text: `${item.vcpu} vCPU` },
    { icon: MemoryStick, text: `${item.memory_gb} GB RAM` },
    { icon: HardDrive, text: `${item.storage_gb} GB NVMe` },
    { icon: ArrowLeftRight, text: `${item.bandwidth_gb.toLocaleString("en-IN")} GB` },
  ];

  return (
    <Card
      className={cn(
        "gap-0 py-0 transition-colors hover:border-foreground/20",
        state === "selling" && "border-primary/40 ring-1 ring-primary/20",
      )}
    >
      <div className="space-y-5 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="flex items-center gap-1.5 font-semibold">
              <span className="truncate">{title}</span>
              {item.is_popular && <Flame className="size-3.5 shrink-0 text-warning" aria-label="Popular" />}
            </h3>
            {item.mine && item.mine.name !== item.name ? (
              <p className="truncate text-xs text-muted-foreground">Catalog: {item.name}</p>
            ) : null}
          </div>
          {state !== "new" && (
            <ToneBadge tone={STATUS[state].tone} dot className="shrink-0">
              {STATUS[state].label}
            </ToneBadge>
          )}
        </div>

        {list === null || cost === null ? (
          <p className="py-3 text-sm text-muted-foreground">Not offered with {cycle} billing.</p>
        ) : state === "new" || mine === null ? (
          <div>
            <p className="text-xs font-medium text-muted-foreground">Your cost</p>
            <p className="flex items-baseline gap-1">
              <span className="text-3xl font-bold tracking-tight tabular-nums">{formatPrice(toFine(cost))}</span>
              <span className="text-sm text-muted-foreground">/{CYCLE_UNIT[cycle]}</span>
            </p>
            <p className="mt-1 flex items-center gap-2 text-xs">
              <span className="text-muted-foreground line-through tabular-nums">{formatPrice(toFine(list))}</span>
              <span className="rounded-full bg-success/10 px-1.5 py-0.5 font-medium text-success">
                −{formatPercent(item.discount)}
              </span>
            </p>
          </div>
        ) : (
          <div>
            <p className="text-xs font-medium text-muted-foreground">Your price</p>
            <p className="flex items-baseline gap-1">
              <span className="text-3xl font-bold tracking-tight tabular-nums">{formatPrice(toFine(mine))}</span>
              <span className="text-sm text-muted-foreground">/{CYCLE_UNIT[cycle]}</span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              Cost {formatPrice(toFine(cost))} ·{" "}
              <span className={cn("font-medium", margin! < 0 ? "text-destructive" : "text-success")}>
                {margin! < 0 ? "Loss" : "Margin"} {formatPrice(margin!, { signed: true })}
              </span>
            </p>
          </div>
        )}

        <ul className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
          {specs.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-2 text-muted-foreground">
              <Icon className="size-4 shrink-0" aria-hidden />
              <span className="truncate text-foreground">{text}</span>
            </li>
          ))}
        </ul>

        <PackageTags item={item} />
      </div>

      <div className="mt-auto flex gap-2 border-t p-4">
        {state === "selling" ? (
          <>
            <Button variant="outline" className="flex-1" onClick={onEdit} aria-label={`Edit ${title}`}>
              <Pencil /> Edit
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" aria-label={`More actions for ${title}`}>
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem variant="destructive" onSelect={onStop}>
                  <CircleStop /> Stop selling
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        ) : (
          <Button
            className="flex-1"
            variant={state === "new" ? "default" : "outline"}
            onClick={onEdit}
            aria-label={`Sell ${title}`}
          >
            <Plus /> {state === "hidden" ? "Sell again" : "Sell this package"}
          </Button>
        )}
      </div>
    </Card>
  );
}

function Catalog() {
  const qc = useQueryClient();
  const catalog = useCatalog();
  const filter = usePackageFilter();
  const [cycle, setCycle] = useState<Cycle>("monthly");
  const [picked, setPicked] = useState<Show | null>(null);
  const [search, setSearch] = useState("");
  // The ids are kept after closing, so a dialog's text doesn't change while it goes away.
  const [editing, setEditing] = useState<{ id: number; open: boolean } | null>(null);
  const [stopping, setStopping] = useState<{ id: number; open: boolean } | null>(null);

  const disable = useAppMutation({
    mutationFn: packageApi.disable,
    successMessage: "Package is no longer on sale.",
    onSettled: () => {
      setStopping((s) => s && { ...s, open: false });
      return qc.invalidateQueries({ queryKey: qk.catalog });
    },
  });

  if (catalog.isPending) {
    return (
      <div className="space-y-5" role="status" aria-label="Loading packages">
        <StatGridSkeleton count={3} className="xl:grid-cols-3" />
        <CardGridSkeleton count={6} />
      </div>
    );
  }
  if (!catalog.data) {
    return (
      <Card>
        <ErrorState error={catalog.error} onRetry={() => catalog.refetch()} />
      </Card>
    );
  }

  const items = catalog.data;
  if (!items.length) {
    return (
      <Card>
        <EmptyState
          icon={Package}
          title="No packages yet"
          description="The MetroVPS catalog is empty at the moment. Please check back later."
        />
      </Card>
    );
  }

  const count = (state: Show) => items.filter((p) => state === "all" || stateOf(p) === state).length;
  const show: Show = picked ?? (count("selling") ? "selling" : "all");
  const query = search.trim().toLowerCase();
  const rows = items.filter(
    (p) =>
      (show === "all" || stateOf(p) === show) &&
      filter.matches(p) &&
      (!query || `${p.name} ${p.mine?.name ?? ""}`.toLowerCase().includes(query)),
  );
  const losing = items.filter(atLoss).length;
  const byId = (id: number | undefined) => items.find((p) => p.id === id);
  const stopTarget = byId(stopping?.id);
  const tabs: { value: Show; label: string }[] = [
    { value: "selling", label: "Selling" },
    { value: "hidden", label: "Stopped" },
    { value: "new", label: "Not added" },
    { value: "all", label: "All" },
  ];

  return (
    <div className="space-y-5">
      <Stagger className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          icon={Store}
          label="On sale"
          value={String(count("selling"))}
          hint="Customers can order these"
          tone="success"
        />
        <StatCard
          icon={Package}
          label="Ready to add"
          value={String(count("new"))}
          hint="In the catalog, not in your shop"
          onClick={() => setPicked("new")}
        />
        <StatCard
          icon={TriangleAlert}
          label="Below cost"
          value={String(losing)}
          hint={losing ? "Raise these prices" : "Every price covers its cost"}
          tone={losing ? "danger" : "neutral"}
        />
      </Stagger>

      {losing > 0 && (
        <Alert variant="destructive">
          <TriangleAlert />
          <AlertDescription>
            {losing} package{losing === 1 ? " is" : "s are"} priced below what MetroVPS charges you. Edit them to stop
            losing money on each order.
          </AlertDescription>
        </Alert>
      )}

      <Card className="scroll-mt-14 gap-0 overflow-clip py-0">
        <StickyToolbar className="rounded-t-xl">
          <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center lg:justify-between">
            <Tabs value={show} onValueChange={(v) => setPicked(v as Show)}>
              <TabsList className="max-w-full justify-start overflow-x-auto">
                {tabs.map((t) => (
                  <TabsTrigger key={t.value} value={t.value}>
                    {t.label}
                    <span className="ml-1 rounded-full bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">
                      {count(t.value)}
                    </span>
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            <div className="relative lg:w-64">
              <Search
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="search"
                aria-label="Search packages"
                placeholder="Search packages"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 bg-muted/30 px-4 py-3 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:*:shrink-0">
            <CycleSwitch value={cycle} onChange={setCycle} />
            <PackageFilters filter={filter} />
          </div>
        </StickyToolbar>

        {rows.length ? (
          <div className="grid grid-cols-1 gap-4 bg-muted/20 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {rows.map((item) => (
              <PackageCard
                key={item.id}
                item={item}
                cycle={cycle}
                onEdit={() => setEditing({ id: item.id, open: true })}
                onStop={() => setStopping({ id: item.id, open: true })}
              />
            ))}
          </div>
        ) : (
          <NoMatches
            onReset={() => {
              filter.reset();
              setPicked("all");
              setSearch("");
            }}
          />
        )}
        <p className="border-t px-4 py-3 text-xs text-muted-foreground">
          Showing {rows.length} of {items.length} packages · prices per {CYCLE_UNIT[cycle]}
        </p>
      </Card>

      <PackageDialog
        open={Boolean(editing?.open)}
        item={byId(editing?.id)}
        onClose={() => setEditing((s) => s && { ...s, open: false })}
      />
      <ConfirmDialog
        open={Boolean(stopping?.open)}
        onClose={() => setStopping((s) => s && { ...s, open: false })}
        onConfirm={() => stopTarget && disable.mutate(stopTarget.id)}
        loading={disable.isPending}
        title="Stop selling this package?"
        confirmLabel="Stop selling"
        description={`Customers will no longer see "${stopTarget?.mine?.name ?? ""}". Its name and prices are kept, so you can sell it again any time.`}
      />
    </div>
  );
}

/** Resellers choose what to sell once their company is approved. */
export function ProviderPackages() {
  const company = useCompany();
  if (company.isPending) return <PageSkeleton />;
  if (company.isError) return <ErrorState error={company.error} onRetry={() => company.refetch()} />;

  const active = company.data?.status === "active";
  return (
    <>
      <PageHeader
        title="Packages"
        description="Choose what your customers can buy, under your own names and prices."
        actions={
          active && (
            <ButtonLink href="/wallet" variant="outline">
              <Wallet className="size-4" /> Wallet
            </ButtonLink>
          )
        }
      />
      {active ? (
        <Catalog />
      ) : (
        <Card>
          <EmptyState
            icon={Lock}
            title="Available after approval"
            description="Once your company is verified and active, you can choose packages and set your prices."
            action={<ButtonLink href="/company">Go to company</ButtonLink>}
          />
        </Card>
      )}
    </>
  );
}
