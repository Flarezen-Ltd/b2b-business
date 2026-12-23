"use client";

import { ChevronsUpDown, LifeBuoy, Lock, LogOut, UserCog } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useBrand } from "@/components/providers/brand-provider";
import { Logo, LogoMark } from "@/components/shared/logo";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import type { User } from "@/types/api";
import { SidebarBalance } from "./sidebar-balance";

export function AppSidebar({
  role,
  user,
  onSignOut,
  signingOut,
}: {
  role: Role;
  user: User;
  onSignOut: () => void;
  signingOut: boolean;
}) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  const company = useCompany(role === "provider");
  const locked = company.data?.status !== "active";
  const { supportEmail } = useBrand();
  const requests = useCustomerDeposits(role === "provider" && !locked);
  const waiting = requests.data?.filter((d) => d.status === "pending").length ?? 0;
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const items = NAV[role].filter((item) => !item.inMenu);
  const groups = [...new Set(items.map((item) => item.group))];
  const workspace = company.data?.name ?? "No company yet";
  const close = () => setOpenMobile(false);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="gap-3">
        <Link
          href={`/dashboard`}
          onClick={close}
          aria-label="Dashboard home"
          className="flex h-8 items-center px-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
        >
          <Logo className="h-6 group-data-[collapsible=icon]:hidden" />
          <LogoMark className="hidden size-8 group-data-[collapsible=icon]:grid" />
        </Link>
        <div className="overflow-hidden rounded-lg border bg-card group-data-[collapsible=icon]:hidden">
          {role === "provider" && (
            <div className="flex items-center gap-2 px-3 py-2">
              <p className="min-w-0 flex-1 truncate text-sm font-semibold">{workspace}</p>
              {company.data && <StatusBadge status={company.data.stage} label={STAGE_INFO[company.data.stage].label} />}
            </div>
          )}
          <SidebarBalance role={role} className={role === "provider" ? "border-t" : undefined} />
        </div>
      </SidebarHeader>

      <SidebarContent className="gap-0">
        {groups.map((group, i) => (
          <SidebarGroup key={group} className="py-1 group-data-[collapsible=icon]:py-0">
            {i > 0 && <SidebarSeparator className="mx-auto mb-2 hidden w-6 group-data-[collapsible=icon]:block" />}
            {group && (
              <SidebarGroupLabel aria-hidden className="h-7">
                {group}
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu aria-label={group || "Overview"} className="gap-0.5">
                {items
                  .filter((item) => item.group === group)
                  .map((item) => {
                    const active = isActive(item.href);
                    const showLock = item.needsActiveCompany && locked;
                    const badge = item.countsDeposits && !locked ? waiting : 0;
                    return (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton
                          asChild
                          isActive={active}
                          tooltip={item.label}
                          className="font-medium text-muted-foreground hover:text-foreground data-[active=true]:bg-primary/10 data-[active=true]:font-semibold data-[active=true]:text-brand-ink"
                        >
                          <Link href={item.href} onClick={close} aria-current={active ? "page" : undefined}>
                            <item.icon />
                            <span>{item.label}</span>
                            {showLock && (
                              <Lock
                                className="ml-auto size-3.5 opacity-50"
                                aria-label="Locked until your company is approved"
                              />
                            )}
                          </Link>
                        </SidebarMenuButton>
                        {badge > 0 && (
                          <SidebarMenuBadge className="bg-warning/15 text-warning">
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

      <SidebarFooter>
        <SidebarMenu>
          {role === "customer" && supportEmail && (
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Get help" className="text-muted-foreground hover:text-foreground">
                <a href={`mailto:${supportEmail}`}>
                  <LifeBuoy />
                  <span>Get help</span>
                </a>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton size="lg" className="data-[state=open]:bg-sidebar-accent" aria-label="Account menu">
                  <UserAvatar src={user.avatar} name={user.full_name} className="size-8 text-xs" />
                  <span className="grid min-w-0 flex-1 text-left leading-tight">
                    <span className="truncate text-sm font-medium">{user.full_name}</span>
                    <span className="truncate text-xs text-muted-foreground">{user.email}</span>
                  </span>
                  <ChevronsUpDown className="ml-auto size-4 text-muted-foreground" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side={isMobile ? "bottom" : "right"} align="end" sideOffset={8} className="w-60">
                <DropdownMenuLabel className="flex items-center gap-2 font-normal">
                  <UserAvatar src={user.avatar} name={user.full_name} className="size-8 text-xs" />
                  <span className="grid min-w-0 leading-tight">
                    <span className="truncate text-sm font-medium">{user.full_name}</span>
                    <span className="truncate text-xs text-muted-foreground">{user.email}</span>
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href={`/account`} onClick={close}>
                    <UserCog />
                    Account settings
                  </Link>
                </DropdownMenuItem>
                {supportEmail && (
                  <DropdownMenuItem asChild>
                    <a href={`mailto:${supportEmail}`}>
                      <LifeBuoy />
                      Contact support
                    </a>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  disabled={signingOut}
                  onSelect={(e) => {
                    e.preventDefault();
                    onSignOut();
                  }}
                >
                  <LogOut />
                  {signingOut ? "Signing out…" : "Sign out"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
