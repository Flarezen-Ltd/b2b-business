"use client";

import { Lock } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useBrand } from "@/components/providers/brand-provider";
import { Logo, LogoMark } from "@/components/shared/logo";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import { NAV } from "@/config/nav";
import { useCompany } from "@/features/provider/queries";
import { useCustomerDeposits } from "@/features/wallet/queries";
import type { Role } from "@/lib/auth/roles";
import { STAGE_INFO } from "@/lib/utils/company";

export function AppSidebar({ role }: { role: Role }) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  const company = useCompany(role === "provider");
  const locked = company.data?.status !== "active";
  const { supportEmail } = useBrand();
  const requests = useCustomerDeposits(role === "provider" && !locked);
  const waiting = requests.data?.filter((d) => d.status === "pending").length ?? 0;
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const groups = [...new Set(NAV[role].map((item) => item.group))];
  const close = () => setOpenMobile(false);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-16 justify-center border-b px-4 group-data-[collapsible=icon]:px-2">
        <Link
          href={`/dashboard`}
          onClick={close}
          aria-label="Dashboard home"
          className="flex h-8 items-center group-data-[collapsible=icon]:justify-center"
        >
          <Logo className="h-7 group-data-[collapsible=icon]:hidden" />
          <LogoMark className="hidden size-8 group-data-[collapsible=icon]:grid" />
        </Link>
      </SidebarHeader>

      <SidebarContent className="gap-0 py-3">
        {groups.map((group, i) => (
          <SidebarGroup key={group} className="px-3 py-0.5 group-data-[collapsible=icon]:px-2">
            {i > 0 && <SidebarSeparator className="mx-auto mb-1 hidden w-6 group-data-[collapsible=icon]:block" />}
            <SidebarGroupLabel
              aria-hidden
              className="h-7 px-3 text-[11px] font-semibold tracking-wider text-muted-foreground/70 uppercase"
            >
              {group}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu aria-label={group}>
                {NAV[role]
                  .filter((item) => item.group === group)
                  .map((item) => {
                    const active = isActive(item.href);
                    const showLock = item.needsActiveCompany && locked;
                    const badge = item.countsDeposits && !locked ? waiting : 0;
                    return (
                      <SidebarMenuItem key={item.href}>
                        {active && (
                          <motion.span
                            layoutId="nav-highlight"
                            aria-hidden
                            transition={{ type: "spring", stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-xl bg-brand-1/12"
                          >
                            <span className="bg-brand-gradient absolute top-1/2 left-0 h-1/2 w-1 -translate-y-1/2 rounded-r-full" />
                          </motion.span>
                        )}
                        <SidebarMenuButton
                          asChild
                          isActive={active}
                          tooltip={item.label}
                          className="relative h-11 gap-3 rounded-xl px-3 font-medium text-muted-foreground hover:bg-muted/70 hover:text-foreground data-[active=true]:bg-transparent data-[active=true]:text-brand-ink [&>svg]:size-[18px] [&>svg]:transition-transform [&>svg]:duration-300 hover:[&>svg]:scale-125 hover:[&>svg]:-rotate-6"
                        >
                          <Link href={item.href} onClick={close} aria-current={active ? "page" : undefined}>
                            <item.icon />
                            <span>{item.label}</span>
                            {showLock && (
                              <Lock
                                className="ml-auto size-3.5! opacity-60"
                                aria-label="Locked until your company is approved"
                              />
                            )}
                          </Link>
                        </SidebarMenuButton>
                        {badge > 0 && (
                          <SidebarMenuBadge className="top-3! rounded-full bg-warning/15 text-warning">
                            {badge}
                            <span className="sr-only"> waiting for approval</span>
                          </SidebarMenuBadge>
                        )}
                      </SidebarMenuItem>
                    );
                  })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="p-3 group-data-[collapsible=icon]:hidden">
        {role === "provider" && (
          <div className="rounded-2xl border bg-muted/50 p-3.5">
            <p className="truncate text-sm font-semibold">{company.data?.name ?? "No company yet"}</p>
            {company.data && (
              <div className="mt-2">
                <StatusBadge status={company.data.stage} label={STAGE_INFO[company.data.stage].label} />
              </div>
            )}
          </div>
        )}
        {role === "customer" && supportEmail && (
          <a
            href={`mailto:${supportEmail}`}
            className="lift spotlight block rounded-2xl border bg-muted/50 p-3.5 text-sm"
          >
            <span className="block font-semibold">Need help?</span>
            <span className="mt-0.5 block truncate text-xs text-muted-foreground">{supportEmail}</span>
          </a>
        )}
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
