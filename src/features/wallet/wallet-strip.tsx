"use client";

import { ArrowRight, BellRing, Plus } from "lucide-react";
import Link from "next/link";
import { ButtonLink } from "@/components/shared/button-link";
import { useBalance, useCustomerDeposits } from "./queries";
import type { Role } from "@/lib/auth/roles";
import { formatMoney, sumMinor } from "@/lib/utils/money";
import { BalanceCard } from "./balance-card";

/** The wallet at a glance on a dashboard. */
export function WalletStrip({ role }: { role: Role }) {
  const balance = useBalance(role);
  const requests = useCustomerDeposits(role === "provider");
  const waiting = requests.data?.filter((d) => d.status === "pending") ?? [];
  const href = `/${role}/wallet`;

  return (
    <div className="mb-6">
      <BalanceCard
        data={balance.data}
        failed={balance.isError}
        owner={role === "provider" ? "Company wallet" : "My wallet"}
      >
        <ButtonLink href={`${href}?add=1`}>
          <Plus /> Add funds
        </ButtonLink>
        <ButtonLink href={href} variant="outline">
          Open wallet <ArrowRight />
        </ButtonLink>
      </BalanceCard>

      {waiting.length > 0 && (
        <Link
          href={`${href}?tab=requests`}
          className="mt-3 flex items-center gap-3 rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 text-sm transition-colors hover:bg-warning/15"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-md bg-warning/15 text-warning">
            <BellRing className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-medium">
              {waiting.length} customer deposit{waiting.length === 1 ? "" : "s"} waiting for approval
            </span>
            <span className="block text-xs text-muted-foreground">
              {formatMoney(
                sumMinor(waiting, (d) => d.amount),
                waiting[0].currency,
              )}{" "}
              in total
            </span>
          </span>
          <ArrowRight className="size-4 shrink-0 text-warning" />
        </Link>
      )}
    </div>
  );
}
