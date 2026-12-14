"use client";

import { BadgePercent, Check, Sparkles } from "lucide-react";
import Link from "next/link";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/spinner";
import { ErrorState } from "@/components/ui/states";
import { useDiscount } from "@/hooks/queries";
import { cn } from "@/lib/utils/cn";
import { formatMoney, toMinor } from "@/lib/utils/money";
import type { Discount } from "@/types/api";

export const formatPercent = (value: string) => `${Number(value).toLocaleString("en-IN")}%`;

/** How far the deposits have come from the current tier towards the next one. */
function progress({ cumulative_deposit, current_tier, next_tier }: Discount) {
  if (!next_tier) return 100;
  const from = toMinor(current_tier?.min_deposit);
  const span = toMinor(next_tier.min_deposit) - from;
  return span > 0 ? Math.min(100, Math.max(0, ((toMinor(cumulative_deposit) - from) / span) * 100)) : 0;
}

/** The reseller's B2B discount and what it takes to reach the next one. */
export function DiscountCard() {
  const discount = useDiscount();

  if (discount.isPending) return <Skeleton className="h-64 rounded-2xl" />;
  if (!discount.data) {
    return (
      <Card>
        <ErrorState error={discount.error} onRetry={() => discount.refetch()} title="Couldn't load your discount" />
      </Card>
    );
  }

  const data = discount.data;
  const { next_tier: next, amount_to_next: remaining, tiers } = data;

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <BadgePercent className="size-5 text-brand-ink" /> Your B2B discount
          </span>
        }
        description={`Based on ${formatMoney(toMinor(data.cumulative_deposit))} of approved deposits`}
        action={
          <Link href="/provider/wallet?add=1" className="text-sm font-semibold text-brand-ink hover:underline">
            Add funds
          </Link>
        }
      />
      <CardBody className="space-y-5">
        <div className="grid grid-cols-2 gap-3 stagger">
          {(
            [
              ["Intel", data.intel_discount],
              ["AMD", data.amd_discount],
            ] as const
          ).map(([name, value]) => (
            <div key={name} className="rounded-2xl border border-line bg-surface-2/40 p-4 text-center">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">{name}</p>
              <p className="mt-1 font-display text-3xl font-semibold text-brand-gradient">{formatPercent(value)}</p>
              <p className="text-xs text-muted">off list price</p>
            </div>
          ))}
        </div>

        {next ? (
          <div>
            <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm">
              <span className="font-medium">
                {remaining ? `${formatMoney(toMinor(remaining))} more for the next tier` : "Next tier"}
              </span>
              <span className="text-muted">
                Intel {formatPercent(next.intel_discount)} · AMD {formatPercent(next.amd_discount)}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Progress to the next discount tier"
              aria-valuenow={Math.round(progress(data))}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2.5 overflow-hidden rounded-full bg-surface-2"
            >
              <div
                className="h-full origin-left animate-[grow-x_0.8s_ease-out_backwards] rounded-full bg-brand-gradient transition-[width] duration-700"
                style={{ width: `${progress(data)}%` }}
              />
            </div>
          </div>
        ) : (
          tiers.length > 0 && (
            <p className="flex items-center gap-2 text-sm font-medium text-success">
              <Sparkles className="size-4" /> You have reached the highest tier.
            </p>
          )
        )}

        {tiers.length > 0 && (
          <ol aria-label="Discount tiers" className="grid gap-2 sm:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
            {tiers.map((tier) => {
              const reached = toMinor(data.cumulative_deposit) >= toMinor(tier.min_deposit);
              const current = tier.min_deposit === data.current_tier?.min_deposit;
              return (
                <li
                  key={tier.min_deposit}
                  aria-current={current ? "step" : undefined}
                  className={cn(
                    "rounded-xl border border-line p-3 text-xs transition-all hover:-translate-y-0.5 hover:border-brand-1/50",
                    current && "border-brand-1/70 bg-brand-1/8",
                    !reached && "text-muted",
                  )}
                >
                  <p className="flex items-center justify-between gap-2 font-semibold tabular-nums">
                    {formatMoney(toMinor(tier.min_deposit))}
                    {reached && <Check className="size-3.5 text-success" aria-label="Reached" />}
                  </p>
                  <p className="mt-1">Intel {formatPercent(tier.intel_discount)}</p>
                  <p>AMD {formatPercent(tier.amd_discount)}</p>
                </li>
              );
            })}
          </ol>
        )}
      </CardBody>
    </Card>
  );
}
