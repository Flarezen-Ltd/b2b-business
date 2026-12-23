"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSidebar } from "@/components/ui/sidebar";
import { NAV } from "@/config/nav";
import type { Role } from "@/lib/auth/roles";
import { cn } from "@/lib/utils/cn";

const ITEM =
  "flex min-w-0 flex-col items-center justify-center gap-1 text-xs font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset";

/** The everyday pages within thumb reach; Menu opens the full sidebar. */
export function MobileNav({ role }: { role: Role }) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  return (
    <nav
      aria-label="Main pages"
      className="fixed inset-x-0 bottom-0 z-20 grid auto-cols-fr grid-flow-col border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {NAV[role]
        .filter((item) => item.short)
        .map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(ITEM, "h-16", active ? "text-brand-ink" : "text-muted-foreground")}
            >
              <item.icon aria-hidden className="size-5" />
              <span className="max-w-full truncate">{item.short}</span>
            </Link>
          );
        })}
      <button type="button" onClick={() => setOpenMobile(true)} className={cn(ITEM, "h-16 text-muted-foreground")}>
        <Menu aria-hidden className="size-5" />
        Menu
      </button>
    </nav>
  );
}
