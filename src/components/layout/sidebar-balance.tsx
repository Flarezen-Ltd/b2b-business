"use client";

import { Wallet } from "lucide-react";
import Link from "next/link";
import { useSidebar } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { useCompany } from "@/features/provider/queries";
import { useBalance } from "@/features/wallet/queries";
import type { Role } from "@/lib/auth/roles";
import { cn } from "@/lib/utils/cn";
import { formatMoney, toMinor } from "@/lib/utils/money";

const FOCUS = "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

/** Resellers have a wallet once their company is approved. */
function useWallet(role: Role) {
  const company = useCompany(role === "provider");
  const enabled = role === "customer" || company.data?.status === "active";
  const { data, isError } = useBalance(role, enabled);
  const text = data ? formatMoney(toMinor(data.balance), data.currency) : isError ? "Unavailable" : null;
  return { enabled, text };
}

/** The wallet balance at the top of the sidebar. */
export function SidebarBalance({ role, className }: { role: Role; className?: string }) {
  const { enabled, text } = useWallet(role);
  const { setOpenMobile } = useSidebar();
  if (!enabled) return null;
  return (
    <Link
      href="/wallet"
      onClick={() => setOpenMobile(false)}
      className={cn("block px-3 py-2 transition-colors hover:bg-accent focus-visible:ring-inset", FOCUS, className)}
    >
      <span className="block text-xs text-muted-foreground">Balance</span>
      {text === null ? (
        <Skeleton className="mt-1 h-5 w-24" />
      ) : (
        <span className="block truncate font-semibold tabular-nums">{text}</span>
      )}
    </Link>
  );
}

/** The balance in the header, for when the sidebar that shows it is closed: on phones, or collapsed to icons. */
export function HeaderBalance({ role }: { role: Role }) {
  const { enabled, text } = useWallet(role);
  const { state } = useSidebar();
  if (!enabled) return null;
  return (
    <Link
      href="/wallet"
      aria-label={text ? `Balance ${text}` : "Balance"}
      className={cn(
        "flex h-8 items-center gap-1.5 rounded-md px-2 text-sm font-semibold tabular-nums transition-colors hover:bg-accent",
        FOCUS,
        state === "expanded" && "md:hidden",
      )}
    >
      <Wallet aria-hidden className="size-4 text-muted-foreground" />
      {text ?? <Skeleton className="h-4 w-16" />}
    </Link>
  );
}
