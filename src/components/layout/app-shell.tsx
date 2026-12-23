"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { AppSkeleton } from "@/components/shared/page-skeleton";
import { useBrand } from "@/components/providers/brand-provider";
import { ErrorState } from "@/components/shared/states";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { NAV } from "@/config/nav";
import { useMe } from "@/features/account/queries";
import { SESSION_EXPIRED_EVENT } from "@/lib/api/client";
import { authApi } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { ROLE_LOGIN, type Role } from "@/lib/auth/roles";
import { AppSidebar } from "./app-sidebar";
import { MobileNav } from "./mobile-nav";
import { QuickSearch } from "./quick-search";
import { HeaderBalance } from "./sidebar-balance";

export function AppShell({ role, defaultOpen, children }: { role: Role; defaultOpen: boolean; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const qc = useQueryClient();
  const me = useMe(role);
  const { name } = useBrand();
  const [loggingOut, setLoggingOut] = useState(false);
  const section = NAV[role].find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  const isSubpage = section && pathname !== section.href;

  // A 401 anywhere (the BFF already cleared the cookies) sends the user back to sign in.
  useEffect(() => {
    const onExpired = (e: Event) => {
      if ((e as CustomEvent<{ role: Role }>).detail.role !== role) return;
      toast.error("Your session has expired. Please sign in again.", { id: "session-expired" });
      qc.clear();
      router.replace(`${ROLE_LOGIN[role]}?next=${encodeURIComponent(pathname)}`);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [role, pathname, qc, router]);

  const signOut = async () => {
    setLoggingOut(true);
    try {
      await authApi.logout(role);
      qc.clear();
      toast.success("You're signed out");
      router.replace(ROLE_LOGIN[role]);
    } catch {
      toast.error("Couldn't sign you out. Check your connection and try again.");
      setLoggingOut(false);
    }
  };

  if (me.isError && !(me.error instanceof ApiError && me.error.status === 401)) {
    return (
      <div className="grid min-h-dvh place-items-center p-6">
        <div className="text-center">
          <ErrorState error={me.error} onRetry={() => me.refetch()} title="Couldn't load your account" />
          <Button variant="ghost" size="sm" onClick={signOut} loading={loggingOut}>
            Sign out
          </Button>
        </div>
      </div>
    );
  }
  if (!me.data) return <AppSkeleton sidebarOpen={defaultOpen} />;
  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <AppSidebar role={role} user={me.data} onSignOut={signOut} signingOut={loggingOut} />
      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b bg-background px-4 sm:px-6">
          <SidebarTrigger className="-ml-1 shrink-0 max-md:hidden" />
          {isSubpage ? (
            <Breadcrumb className="min-w-0">
              <BreadcrumbList className="flex-nowrap">
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link href={section.href}>{section.label}</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>Details</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          ) : (
            <span className="truncate text-sm font-medium md:hidden">{name}</span>
          )}
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <HeaderBalance role={role} />
            <QuickSearch role={role} />
            <ThemeToggle />
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-7xl min-w-0 px-4 pt-6 pb-24 sm:px-6 md:pb-10 lg:pt-8">
          {/* Keyed so that moving to another service or customer starts fresh. */}
          <div key={pathname}>{children}</div>
        </main>
      </SidebarInset>
      <MobileNav role={role} />
    </SidebarProvider>
  );
}
