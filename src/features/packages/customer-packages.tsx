"use client";

import { StickyToolbar } from "@/components/shared/sticky-toolbar";
import { Mail, PackageOpen, Rocket } from "lucide-react";
import { useState } from "react";
import { useBrand } from "@/components/providers/brand-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { useOfferedPackages } from "./queries";
import { cn } from "@/lib/utils/cn";
import { formatPrice, toFine } from "@/lib/utils/money";
import { DeployDialog } from "@/features/servers/deploy-dialog";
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

function PlanCard({
  item,
  cycle,
  supportEmail,
  onDeploy,
}: {
  item: CustomerPackage;
  cycle: Cycle;
  supportEmail: string | null;
  onDeploy: () => void;
}) {
  const price = item[`price_${cycle}`];
  return (
    <article
      aria-label={item.name}
      className="group relative flex flex-col overflow-hidden rounded-xl border bg-card shadow-xs transition-colors hover:border-primary/40"
    >
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-primary transition-transform duration-500 group-hover:scale-x-100"
      />
      <div className="flex-1 space-y-4 p-5">
        <div>
          <h3 className="break-words text-xl font-semibold tracking-tight">{item.name}</h3>
          <div className="mt-2">
            <PackageTags item={item} />
          </div>
        </div>
        <p key={cycle} className={cn("min-h-10", price === null && "text-sm text-muted-foreground")}>
          {price === null ? (
            `Not available for ${cycle} billing.`
          ) : (
            <>
              <span className="text-3xl font-semibold tabular-nums">{formatPrice(toFine(price))}</span>
              <span className="text-sm text-muted-foreground"> /{CYCLE_UNIT[cycle]}</span>
            </>
          )}
        </p>
        <div className="border-t border-border pt-4">
          <PackageSpecs item={item} />
        </div>
      </div>
      {price !== null && (
        <div className="p-4 pt-0">
          {item.pre_order ? (
            supportEmail && (
              <a
                href={`mailto:${supportEmail}?subject=${encodeURIComponent(`Pre-order: ${item.name} (${cycle})`)}`}
                className={cn(buttonVariants({ variant: "outline" }), "w-full")}
              >
                <Mail className="size-4" /> Ask to pre-order
              </a>
            )
          ) : (
            <Button className="w-full" onClick={onDeploy} aria-label={`Deploy ${item.name}`}>
              <Rocket className="size-4" /> Deploy server
            </Button>
          )}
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
  const [deploying, setDeploying] = useState<number | null>(null);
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
        <div className="scroll-mt-16 space-y-4">
          <StickyToolbar className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border p-4 shadow-sm max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:*:shrink-0">
            <CycleSwitch value={cycle} onChange={setCycle} />
            <PackageFilters filter={filter} />
          </StickyToolbar>
          {!matches.length ? (
            <NoMatches onReset={filter.reset} />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {matches.map((item) => (
                <PlanCard
                  key={item.id}
                  item={item}
                  cycle={cycle}
                  supportEmail={supportEmail}
                  onDeploy={() => setDeploying(item.id)}
                />
              ))}
            </div>
          )}
        </div>
      )}
      <DeployDialog
        open={deploying !== null}
        packageId={deploying ?? undefined}
        cycle={cycle}
        onClose={() => setDeploying(null)}
      />
    </>
  );
}
