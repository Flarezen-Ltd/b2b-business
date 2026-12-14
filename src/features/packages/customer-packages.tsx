"use client";

import { Mail, PackageOpen } from "lucide-react";
import { useState } from "react";
import { useBrand } from "@/components/providers/brand-provider";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { useOfferedPackages } from "@/hooks/queries";
import { cn } from "@/lib/utils/cn";
import { formatPrice, toFine } from "@/lib/utils/money";
import type { CustomerPackage } from "@/types/api";
import {
  CYCLE_UNIT,
  CycleSwitch,
  NoMatches,
  PackageFilters,
  PackageGridSkeleton,
  PackageSpecs,
  PackageTags,
  usePackageFilter,
  type Cycle,
} from "./parts";

function PlanCard({ item, cycle, supportEmail }: { item: CustomerPackage; cycle: Cycle; supportEmail: string | null }) {
  const price = item[`price_${cycle}`];
  return (
    <article
      aria-label={item.name}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card spotlight lift"
    >
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-brand-gradient transition-transform duration-500 group-hover:scale-x-100"
      />
      <div className="flex-1 space-y-4 p-5">
        <div>
          <h3 className="break-words font-display text-xl font-semibold tracking-tight">{item.name}</h3>
          <div className="mt-2">
            <PackageTags item={item} />
          </div>
        </div>
        <p key={cycle} className={cn("min-h-10 animate-fade-up", price === null && "text-sm text-muted")}>
          {price === null ? (
            `Not available for ${cycle} billing.`
          ) : (
            <>
              <span className="font-display text-3xl font-semibold tabular-nums">{formatPrice(toFine(price))}</span>
              <span className="text-sm text-muted"> /{CYCLE_UNIT[cycle]}</span>
            </>
          )}
        </p>
        <div className="border-t border-line pt-4">
          <PackageSpecs item={item} />
        </div>
      </div>
      {/* There is no ordering endpoint yet, so an order goes through support. */}
      {supportEmail && price !== null && (
        <div className="p-4 pt-0">
          <a
            href={`mailto:${supportEmail}?subject=${encodeURIComponent(`Order: ${item.name} (${cycle})`)}`}
            className={cn(buttonStyles(), "w-full")}
          >
            <Mail className="size-4" /> Ask to order
          </a>
        </div>
      )}
    </article>
  );
}

export function CustomerPackages() {
  const { supportEmail } = useBrand();
  const packages = useOfferedPackages();
  const filter = usePackageFilter();
  const [cycle, setCycle] = useState<Cycle>("monthly");
  const items = packages.data ?? [];
  const matches = items.filter(filter.matches);

  return (
    <>
      <PageHeader title="Packages" description="Compare our VPS plans and pick the one that fits." />
      {packages.isPending ? (
        <PackageGridSkeleton />
      ) : !packages.data ? (
        <Card>
          <ErrorState error={packages.error} onRetry={() => packages.refetch()} />
        </Card>
      ) : !items.length ? (
        <Card>
          <EmptyState
            icon={PackageOpen}
            title="No packages yet"
            description="Plans will show up here as soon as they are available."
          />
        </Card>
      ) : (
        <div className="space-y-4">
          <Card>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 p-4">
              <CycleSwitch value={cycle} onChange={setCycle} />
              <PackageFilters filter={filter} />
            </div>
          </Card>
          {!matches.length ? (
            <NoMatches onReset={filter.reset} />
          ) : (
            <div className="grid gap-4 stagger sm:grid-cols-2 xl:grid-cols-3">
              {matches.map((item) => (
                <PlanCard key={item.id} item={item} cycle={cycle} supportEmail={supportEmail} />
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
