"use client";

import { ArrowRight, BellRing, Plus } from "lucide-react";
import Link from "next/link";
import { useBalance, useCustomerDeposits } from "@/hooks/queries";
import type { Role } from "@/lib/auth/roles";
import { formatMoney, sumMinor } from "@/lib/utils/money";
import { BalanceCard, walletAction } from "./balance-card";

/** The wallet at a glance on a dashboard. */
export function WalletStrip({ role }: { role: Role }) {
  const balance = useBalance(role);
  const requests = useCustomerDeposits(role === "provider");
  const waiting = requests.data?.filter((d) => d.status === "pending") ?? [];
  const href = `/${role}/wallet`;

  return (
    <div className="mb-5 animate-fade-up [animation-fill-mode:backwards]">
      <BalanceCard
        data={balance.data}
        failed={balance.isError}
        owner={role === "provider" ? "Company wallet" : "My wallet"}
      >
        <Link href={`${href}?add=1`} className={walletAction.solid}>
          <Plus className="size-4" /> Add funds
        </Link>
        <Link href={href} className={walletAction.ghost}>
          Open wallet <ArrowRight className="size-4" />
        </Link>
      </BalanceCard>

      {waiting.length > 0 && (
        <Link
          href={`${href}?tab=requests`}
          className="group mt-3 flex items-center gap-3 rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm transition-all hover:-translate-y-0.5 hover:border-warning/60"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-warning/15 text-warning">
            <BellRing className="size-4 origin-top group-hover:animate-wave" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">
              {waiting.length} customer deposit{waiting.length === 1 ? "" : "s"} waiting for approval
            </span>
            <span className="block text-xs text-muted">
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
