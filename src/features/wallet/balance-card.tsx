"use client";

import { Eye, EyeOff, Plus, RefreshCw, Wallet } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Skeleton } from "@/components/ui/spinner";
import { useCountUp } from "@/hooks/use-count-up";
import { cn } from "@/lib/utils/cn";
import { formatMoney, toMinor } from "@/lib/utils/money";
import type { WalletBalance } from "@/types/api";

const action =
  "inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-all duration-200 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
export const walletAction = {
  solid: cn(action, "shine bg-white text-[#040d1a] hover:-translate-y-0.5 hover:shadow-lg"),
  ghost: cn(action, "border border-white/25 bg-white/10 text-white hover:bg-white/20"),
};

function Amount({ minor, currency }: { minor: number; currency: string }) {
  const shown = useCountUp(minor);
  return (
    <>
      <span aria-hidden>{formatMoney(shown, currency)}</span>
      {/* Screen readers get the real figure, not the frames of the count-up. */}
      <span className="sr-only">{formatMoney(minor, currency)}</span>
    </>
  );
}

/**
 * The wallet itself. The gradient is mixed well towards navy so that white text stays readable
 * whatever brand colour a reseller picks.
 */
export function BalanceCard({
  data,
  failed,
  refreshing,
  onRefresh,
  owner,
  note,
  onAddFunds,
  children,
}: {
  data: WalletBalance | undefined;
  failed: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  owner: string;
  note?: ReactNode;
  onAddFunds?: () => void;
  children?: ReactNode;
}) {
  const [hidden, setHidden] = useState(false);
  return (
    <section
      aria-label="Wallet balance"
      className="relative isolate overflow-hidden rounded-3xl p-6 text-white shadow-[0_24px_50px_-24px_var(--ring)] sm:p-8"
      style={{
        backgroundImage:
          "linear-gradient(135deg, color-mix(in srgb, var(--brand-2) 62%, #040d1a), color-mix(in srgb, var(--brand-2) 26%, #040d1a))",
      }}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -right-16 -top-24 size-72 animate-float rounded-full bg-brand-1/45 blur-3xl" />
        <div className="absolute -bottom-28 left-1/3 size-64 animate-float rounded-full bg-brand-2/40 blur-3xl [animation-delay:-4s]" />
        <div className="absolute -right-10 top-1/2 size-56 -translate-y-1/2 rounded-full border border-white/10" />
        <div className="absolute -right-24 top-1/2 size-56 -translate-y-1/2 rounded-full border border-white/10" />
      </div>

      <div className="flex items-start justify-between gap-3">
        <p className="flex min-w-0 items-center gap-2 text-sm font-medium text-white/75">
          <Wallet className="size-4 shrink-0" />
          <span className="truncate">{owner}</span>
        </p>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setHidden((v) => !v)}
            aria-label={hidden ? "Show balance" : "Hide balance"}
            aria-pressed={hidden}
            className="grid size-9 place-items-center rounded-xl text-white/75 transition-colors hover:bg-white/15 hover:text-white"
          >
            {hidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              aria-label="Refresh balance"
              className="grid size-9 place-items-center rounded-xl text-white/75 transition-colors hover:bg-white/15 hover:text-white"
            >
              <RefreshCw className={cn("size-4", refreshing && "animate-spin")} />
            </button>
          )}
        </div>
      </div>

      <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-white/60">
        Available balance{data && ` · ${data.currency}`}
      </p>
      <div className="mt-1 min-h-12 break-words font-display text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">
        {data ? (
          hidden ? (
            <span aria-label="Balance hidden">••••••</span>
          ) : (
            <Amount minor={toMinor(data.balance)} currency={data.currency} />
          )
        ) : failed ? (
          <span className="text-lg font-medium text-white/80">Balance unavailable</span>
        ) : (
          <Skeleton className="h-11 w-56 opacity-30" />
        )}
      </div>
      {note && <p className="mt-2 text-sm text-white/75">{note}</p>}

      <div className="mt-6 flex flex-wrap gap-3">
        {onAddFunds && (
          <button type="button" onClick={onAddFunds} className={walletAction.solid}>
            <Plus className="size-4" /> Add funds
          </button>
        )}
        {children}
      </div>
    </section>
  );
}
