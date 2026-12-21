"use client";

import { Eye, EyeOff, Plus, RefreshCw, Wallet } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useCountUp } from "@/hooks/use-count-up";
import { cn } from "@/lib/utils/cn";
import { formatMoney, toMinor } from "@/lib/utils/money";
import type { WalletBalance } from "@/types/api";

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

/** The wallet itself: balance, refresh, hide and the main actions. */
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
    <Card aria-label="Wallet balance" role="region" className="gap-4 p-6">
      <div className="flex items-start justify-between gap-3">
        <p className="flex min-w-0 items-center gap-2 text-sm font-medium text-muted-foreground">
          <Wallet className="size-4 shrink-0" />
          <span className="truncate">{owner}</span>
        </p>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setHidden((v) => !v)}
            aria-label={hidden ? "Show balance" : "Hide balance"}
            aria-pressed={hidden}
          >
            {hidden ? <EyeOff /> : <Eye />}
          </Button>
          {onRefresh && (
            <Button variant="ghost" size="icon-sm" onClick={onRefresh} aria-label="Refresh balance">
              <RefreshCw className={cn(refreshing && "animate-spin")} />
            </Button>
          )}
        </div>
      </div>

      <div>
        <p className="text-xs font-medium text-muted-foreground">Available balance{data && ` · ${data.currency}`}</p>
        <div className="mt-1 min-h-10 text-3xl font-semibold tracking-tight break-words tabular-nums sm:text-4xl">
          {data ? (
            hidden ? (
              <span aria-label="Balance hidden">••••••</span>
            ) : (
              <Amount minor={toMinor(data.balance)} currency={data.currency} />
            )
          ) : failed ? (
            <span className="text-base font-medium text-muted-foreground">Balance unavailable</span>
          ) : (
            <Skeleton className="h-10 w-56" />
          )}
        </div>
        {note && <p className="mt-1.5 text-sm text-muted-foreground">{note}</p>}
      </div>

      {(onAddFunds || children) && (
        <div className="flex flex-wrap gap-2">
          {onAddFunds && (
            <Button onClick={onAddFunds}>
              <Plus /> Add funds
            </Button>
          )}
          {children}
        </div>
      )}
    </Card>
  );
}
