"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Flame, Lock, Package, Pencil, Plus, Search, TriangleAlert, Wallet } from "lucide-react";
import { useState } from "react";
import { ToneBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/shared/button-link";
import { Card } from "@/components/ui/card";
import { Chips } from "@/components/shared/chips";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { TextField } from "@/components/shared/fields";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/loading";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { useAppMutation } from "@/hooks/use-app-mutation";
import { useCatalog } from "./queries";
import { useCompany } from "@/features/provider/queries";
import { packageApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/api/keys";
import { cn } from "@/lib/utils/cn";
import { formatPrice, toFine } from "@/lib/utils/money";
import { CYCLES } from "@/lib/validation";
import type { CatalogPackage } from "@/types/api";
import { formatPercent } from "./discount-card";
// import { DiscountCard } from "./discount-card";
import { PackageDialog } from "./package-dialog";
import {
  CYCLE_UNIT,
  CycleSwitch,
  NoMatches,
  PackageFilters,
  PackageGridSkeleton,
  PackageSpecs,
  PackageTags,
  PROCESSOR_LABEL,
  REGION_LABEL,
  usePackageFilter,
  type Cycle,
} from "./parts";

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

function CatalogCard({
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
  const list = item[`price_${cycle}`];
  const cost = item.cost[cycle];
  const mine = item.mine?.[`price_${cycle}`] ?? null;
  const margin = mine !== null && cost !== null ? toFine(mine) - toFine(cost) : null;
  const title = item.mine?.name ?? item.name;

  return (
    <article
      aria-label={title}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border bg-card shadow-xs transition-colors hover:border-foreground/20",
        state === "selling" ? "border-primary/45" : "border-border",
      )}
    >
      {state === "selling" && <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-primary" />}
      <div className="flex-1 space-y-4 p-5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="min-w-0 break-words text-lg font-semibold tracking-tight">{title}</h3>
            {item.is_popular && (
              <ToneBadge tone="warning" className="shrink-0">
                <Flame className="size-3" aria-hidden /> Popular
              </ToneBadge>
            )}
          </div>
          {item.mine && <p className="text-xs text-muted-foreground">Catalog: {item.name}</p>}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <PackageTags item={item} />
            {state === "selling" && (
              <ToneBadge tone="success" dot>
                Selling
              </ToneBadge>
            )}
            {state === "hidden" && <ToneBadge dot>Stopped</ToneBadge>}
          </div>
        </div>

        <PackageSpecs item={item} />

        {/* Keyed so the figures replay their entrance when the billing cycle changes. */}
        <dl key={cycle} className="space-y-1.5 rounded-xl bg-muted/50 p-3.5 text-sm">
          {list === null ? (
            <p className="text-muted-foreground">Not available for {cycle} billing.</p>
          ) : (
            <>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">List price</dt>
                <dd className="tabular-nums text-muted-foreground line-through">{formatPrice(toFine(list))}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt>
                  Your cost <span className="text-xs text-success">−{formatPercent(item.discount)}</span>
                </dt>
                <dd className="font-semibold tabular-nums">{cost === null ? "—" : formatPrice(toFine(cost))}</dd>
              </div>
              {item.mine && (
                <div className="flex items-baseline justify-between gap-3 border-t border-border pt-1.5">
                  <dt>Your price</dt>
                  <dd className="text-right">
                    <span className="block text-lg font-semibold tabular-nums">
                      {mine === null ? (
                        <span className="text-sm font-normal text-muted-foreground">Not offered</span>
                      ) : (
                        <>
                          {formatPrice(toFine(mine))}
                          <span className="text-xs font-normal text-muted-foreground"> /{CYCLE_UNIT[cycle]}</span>
                        </>
                      )}
                    </span>
                    {margin !== null && (
                      <span className={cn("text-xs font-medium", margin < 0 ? "text-destructive" : "text-success")}>
                        {margin < 0 ? "Loss " : "Margin "}
                        {formatPrice(margin, { signed: true })}
                      </span>
                    )}
                  </dd>
                </div>
              )}
            </>
          )}
        </dl>
      </div>

      <div className="flex gap-2 border-t border-border p-4">
        {state === "selling" ? (
          <>
            <Button variant="outline" className="flex-1" onClick={onEdit} aria-label={`Edit ${title}`}>
              <Pencil className="size-3.5" /> Edit
            </Button>
            <Button variant="destructive-soft" onClick={onStop} aria-label={`Stop selling ${title}`}>
              Stop selling
            </Button>
          </>
        ) : (
          <Button className="flex-1" onClick={onEdit} aria-label={`Sell ${title}`}>
            <Plus className="size-4" /> {state === "hidden" ? "Sell again" : "Sell this package"}
          </Button>
        )}
      </div>
    </article>
  );
}

function SellingRow({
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
  const title = item.mine?.name ?? item.name;
  const cost = item.cost[cycle];
  const mine = item.mine?.[`price_${cycle}`] ?? null;
  const margin = mine !== null && cost !== null ? toFine(mine) - toFine(cost) : null;

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4 transition-colors hover:bg-muted/50">
      <div className="min-w-48 flex-1">
        <p className="break-words font-semibold">{title}</p>
        <p className="text-xs text-muted-foreground">
          {item.vcpu} vCPU · {item.memory_gb} GB RAM · {item.storage_gb} GB NVMe · {PROCESSOR_LABEL[item.processor]} ·{" "}
          {REGION_LABEL[item.region]}
        </p>
      </div>
      <div key={cycle} className="text-right">
        {mine === null ? (
          <p className="text-sm text-muted-foreground">Not offered {cycle}</p>
        ) : (
          <>
            <p className="font-semibold tabular-nums">
              {formatPrice(toFine(mine))}
              <span className="text-xs font-normal text-muted-foreground"> /{CYCLE_UNIT[cycle]}</span>
            </p>
            {margin !== null && (
              <p className={cn("text-xs font-medium", margin < 0 ? "text-destructive" : "text-success")}>
                {margin < 0 ? "Loss " : "Margin "}
                {formatPrice(margin, { signed: true })}
              </p>
            )}
          </>
        )}
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onEdit} aria-label={`Edit ${title}`}>
          <Pencil className="size-3.5" /> Edit
        </Button>
        <Button variant="destructive-soft" size="sm" onClick={onStop} aria-label={`Stop selling ${title}`}>
          Stop selling
        </Button>
      </div>
    </li>
  );
}

function Catalog() {
  const qc = useQueryClient();
  const catalog = useCatalog();
  const filter = usePackageFilter();
  const [cycle, setCycle] = useState<Cycle>("monthly");
  // The catalog opens on everything; the on-sale packages already have their own section above.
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

  if (catalog.isPending) return <PackageGridSkeleton />;
  if (!catalog.data) {
    return (
      <Card>
        <ErrorState error={catalog.error} onRetry={() => catalog.refetch()} />
      </Card>
    );
  }

  const items = catalog.data;
  const show: Show = picked ?? "all";
  const byId = (id: number | undefined) => items.find((p) => p.id === id);
  const query = search.trim().toLowerCase();
  const visible = items.filter(
    (p) => filter.matches(p) && (!query || `${p.name} ${p.mine?.name ?? ""}`.toLowerCase().includes(query)),
  );
  const selling = visible.filter((p) => stateOf(p) === "selling");
  const offers = visible.filter((p) => show === "all" || stateOf(p) === show);
  const sellingTotal = items.filter((p) => stateOf(p) === "selling").length;
  const countOffer = (state: Show) => items.filter((p) => state === "all" || stateOf(p) === state).length;
  const losing = items.filter(atLoss).length;
  const stopTarget = byId(stopping?.id);
  const filtered = visible.length !== items.length;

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

  const grid = (list: CatalogPackage[]) => (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {list.map((item) => (
        <CatalogCard
          key={item.id}
          item={item}
          cycle={cycle}
          onEdit={() => setEditing({ id: item.id, open: true })}
          onStop={() => setStopping({ id: item.id, open: true })}
        />
      ))}
    </div>
  );

  return (
    <div className="space-y-8">
      <Card>
        <div className="space-y-3 p-4">
          <div className="relative sm:max-w-xs">
            <Search
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <TextField
              type="search"
              aria-label="Search packages"
              placeholder="Search by name"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 pl-9"
            />
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border pt-3">
            <CycleSwitch value={cycle} onChange={setCycle} />
            <PackageFilters filter={filter} />
          </div>
        </div>
      </Card>

      <section aria-labelledby="on-sale">
        <Card className="overflow-hidden border-primary/40">
          <span aria-hidden className="block h-1 bg-primary" />
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
            <div>
              <h2 id="on-sale" className="flex items-center gap-2 text-lg font-semibold">
                On sale
                <ToneBadge tone="success" dot>
                  {sellingTotal} selling
                </ToneBadge>
              </h2>
              <p className="text-sm text-muted-foreground">What your customers can order right now.</p>
            </div>
          </div>
          {losing > 0 && (
            <p
              role="status"
              className="flex items-center gap-2 border-b border-destructive/30 bg-destructive/10 px-5 py-3 text-sm"
            >
              <TriangleAlert className="size-4 shrink-0 text-destructive" />
              {losing} package{losing === 1 ? " is" : "s are"} priced below your cost.
            </p>
          )}
          {selling.length ? (
            <ul className="divide-y divide-border">
              {selling.map((item) => (
                <SellingRow
                  key={item.id}
                  item={item}
                  cycle={cycle}
                  onEdit={() => setEditing({ id: item.id, open: true })}
                  onStop={() => setStopping({ id: item.id, open: true })}
                />
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={Package}
              title={sellingTotal && filtered ? "No on-sale package matches" : "Nothing on sale yet"}
              description={
                sellingTotal && filtered
                  ? "Clear the search or filters to see everything you sell."
                  : "Pick a package from the catalog below and set your price to start selling."
              }
            />
          )}
        </Card>
      </section>

      <section aria-labelledby="catalog" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="catalog" className="text-lg font-semibold">
              Catalog
            </h2>
            <p className="text-sm text-muted-foreground">
              Every package, including the ones on sale above. Add one to your shop, or sell a stopped one again.
            </p>
          </div>
          <Chips
            label="Show"
            value={show}
            onChange={setPicked}
            options={[
              { value: "all", label: "All", count: countOffer("all") },
              { value: "selling", label: "Selling", count: countOffer("selling") },
              { value: "hidden", label: "Stopped", count: countOffer("hidden") },
              { value: "new", label: "Not added", count: countOffer("new") },
            ]}
          />
        </div>
        {offers.length ? (
          grid(offers)
        ) : (
          <NoMatches
            onReset={() => {
              filter.reset();
              setPicked("all");
              setSearch("");
            }}
          />
        )}
      </section>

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
            <ButtonLink href="/provider/wallet" variant="outline">
              <Wallet className="size-4" /> Wallet
            </ButtonLink>
          )
        }
      />
      {active ? (
        <div className="space-y-5">
          {/* <DiscountCard /> */}
          <Catalog />
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={Lock}
            title="Available after approval"
            description="Once your company is verified and active, you can choose packages and set your prices."
            action={<ButtonLink href="/provider/company">Go to company</ButtonLink>}
          />
        </Card>
      )}
    </>
  );
}
