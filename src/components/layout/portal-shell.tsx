"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ChevronsLeft, Lock, LogOut, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Logo, LogoMark } from "@/components/ui/logo";
import { FullScreenLoader } from "@/components/ui/spinner";
import { ErrorState } from "@/components/ui/states";
import { StatusBadge } from "@/components/ui/badge";
import { useBrand } from "@/components/providers/brand-provider";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { NAV, ROLE_LABEL } from "@/config/nav";
import { useCompany, useCustomerDeposits, useMe } from "@/hooks/queries";
import { SESSION_EXPIRED_EVENT } from "@/lib/api/client";
import { authApi } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { ROLE_LOGIN, type Role } from "@/lib/auth/roles";
import { cn } from "@/lib/utils/cn";
import { STAGE_INFO } from "@/lib/utils/company";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setMobileNav, toggleSidebar } from "@/store/ui-slice";

function Sidebar({ role, collapsed, onNavigate }: { role: Role; collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const company = useCompany(role === "provider");
  const locked = company.data?.status !== "active";
  const { supportEmail } = useBrand();
  const requests = useCustomerDeposits(role === "provider" && !locked);
  const waiting = requests.data?.filter((d) => d.status === "pending").length ?? 0;
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const activeIndex = NAV[role].findIndex((item) => isActive(item.href));

  return (
    <div className="flex h-full flex-col">
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-line",
          collapsed ? "justify-center px-2" : "px-5",
        )}
      >
        <Link href={`/${role}/dashboard`} onClick={onNavigate} aria-label="Dashboard home">
          {collapsed ? <LogoMark /> : <Logo className="h-7" />}
        </Link>
      </div>
      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-5">
        <ul className="relative space-y-1">
          {/* One highlight that slides between items; each row is h-11 with a 4px gap. */}
          {activeIndex >= 0 && (
            <li
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 !mt-0 h-11 rounded-xl bg-brand-1/12 transition-transform duration-500 ease-[cubic-bezier(0.34,1.3,0.64,1)]"
              style={{ transform: `translateY(${activeIndex * 48}px)` }}
            >
              <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-brand-gradient" />
            </li>
          )}
          {NAV[role].map((item) => {
            const active = isActive(item.href);
            const showLock = item.needsActiveCompany && locked;
            const badge = item.countsDeposits && !locked ? waiting : 0;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  title={collapsed ? item.label : undefined}
                  aria-label={collapsed ? `${item.label}${badge ? `, ${badge} waiting for approval` : ""}` : undefined}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                    collapsed && "justify-center px-0",
                    active ? "text-brand-ink" : "text-muted hover:bg-surface-2/70 hover:text-fg",
                  )}
                >
                  <item.icon className="size-[18px] shrink-0 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-125" />
                  {!collapsed && (
                    <span className="truncate transition-transform duration-300 group-hover:translate-x-0.5">
                      {item.label}
                    </span>
                  )}
                  {badge > 0 &&
                    (collapsed ? (
                      <span aria-hidden className="absolute right-3 top-2.5 size-2 rounded-full bg-warning" />
                    ) : (
                      <span className="ml-auto min-w-5 animate-pop rounded-full bg-warning/15 px-1.5 py-0.5 text-center text-[11px] font-semibold leading-none text-warning">
                        {badge}
                        <span className="sr-only"> waiting for approval</span>
                      </span>
                    ))}
                  {!collapsed && showLock && (
                    <Lock className="ml-auto size-3.5 opacity-60" aria-label="Locked until your company is approved" />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {!collapsed && company.data && (
        <div className="m-3 rounded-2xl border border-line bg-surface-2/50 p-3.5">
          <p className="truncate text-sm font-semibold">{company.data.name}</p>
          <div className="mt-2">
            <StatusBadge status={company.data.stage} label={STAGE_INFO[company.data.stage].label} />
          </div>
        </div>
      )}
      {!collapsed && role === "customer" && supportEmail && (
        <a
          href={`mailto:${supportEmail}`}
          className="m-3 block rounded-2xl border border-line bg-surface-2/50 p-3.5 text-sm spotlight lift"
        >
          <span className="block font-semibold">Need help?</span>
          <span className="mt-0.5 block truncate text-xs text-muted">{supportEmail}</span>
        </a>
      )}
    </div>
  );
}

export function PortalShell({ role, children }: { role: Role; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const qc = useQueryClient();
  const dispatch = useAppDispatch();
  const collapsed = useAppSelector((s) => s.ui.sidebarCollapsed);
  const mobileOpen = useAppSelector((s) => s.ui.mobileNavOpen);
  const me = useMe(role);
  const [loggingOut, setLoggingOut] = useState(false);
  const closeMenu = () => dispatch(setMobileNav(false));

  // A 401 anywhere (the BFF already cleared the cookies) sends the user back to sign in.
  useEffect(() => {
    const onExpired = (e: Event) => {
      if ((e as CustomEvent<{ role: Role }>).detail.role !== role) return;
      toast.error("Your session has expired. Please sign in again.", {
        id: "session-expired",
      });
      qc.clear();
      router.replace(`${ROLE_LOGIN[role]}?next=${encodeURIComponent(pathname)}`);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [role, pathname, qc, router]);

  useEffect(() => {
    dispatch(setMobileNav(false));
  }, [pathname, dispatch]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && dispatch(setMobileNav(false));
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen, dispatch]);

  const signOut = async () => {
    setLoggingOut(true);
    try {
      await authApi.logout(role);
      qc.clear();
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
  if (!me.data) return <FullScreenLoader />;

  const { full_name: name, email, avatar } = me.data;

  return (
    <div className="relative isolate min-h-dvh">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -right-40 -top-40 size-[520px] rounded-full bg-brand-1/10 blur-[120px]" />
        <div className="absolute -bottom-48 left-1/4 size-[460px] rounded-full bg-brand-2/10 blur-[130px]" />
      </div>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-brand-2 focus:px-4 focus:py-2 focus:text-brand-fg"
      >
        Skip to content
      </a>

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 hidden border-r border-line bg-surface/80 backdrop-blur-xl transition-[width] duration-300 lg:block",
          collapsed ? "w-[76px]" : "w-64",
        )}
      >
        <Sidebar role={role} collapsed={collapsed} />
        <button
          onClick={() => dispatch(toggleSidebar())}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute -right-3 top-[52px] grid size-6 place-items-center rounded-full border border-line bg-surface text-muted shadow transition-all hover:scale-125 hover:border-brand-1/60 hover:text-fg"
        >
          <ChevronsLeft className={cn("size-3.5 transition-transform", collapsed && "rotate-180")} />
        </button>
      </aside>

      <div className={cn("fixed inset-0 z-40 lg:hidden", mobileOpen ? "visible" : "invisible delay-300")}>
        <div
          onClick={closeMenu}
          className={cn(
            "absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300",
            mobileOpen ? "opacity-100" : "opacity-0",
          )}
        />
        <aside
          className={cn(
            "absolute inset-y-0 left-0 w-72 max-w-[85vw] border-r border-line bg-surface transition-transform duration-300",
            mobileOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-3 top-3.5"
            onClick={closeMenu}
            aria-label="Close menu"
          >
            <X className="size-4" />
          </Button>
          <Sidebar role={role} collapsed={false} onNavigate={closeMenu} />
        </aside>
      </div>

      <div className={cn("transition-[padding] duration-300", collapsed ? "lg:pl-[76px]" : "lg:pl-64")}>
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-bg/75 px-4 backdrop-blur-xl sm:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => dispatch(setMobileNav(true))}
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </Button>
          <span className="hidden rounded-full border border-line bg-surface-2/70 px-3 py-1 text-xs font-medium text-muted sm:inline">
            {ROLE_LABEL[role]}
          </span>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Link
              href={`/${role}/account`}
              className="flex items-center gap-3 rounded-xl border border-line bg-surface/70 p-1 transition-all hover:border-brand-1/50 hover:shadow-card sm:pr-3"
            >
              <Avatar src={avatar} name={name} className="size-8 text-xs" />
              <span className="hidden min-w-0 leading-tight sm:block">
                <span className="block max-w-36 truncate text-sm font-medium">{name}</span>
                <span className="block max-w-36 truncate text-xs text-muted">{email}</span>
              </span>
            </Link>
            <Button
              variant="outline"
              size="icon"
              onClick={signOut}
              loading={loggingOut}
              aria-label="Sign out"
              title="Sign out"
            >
              {!loggingOut && <LogOut className="size-4" />}
            </Button>
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
          {/* Keyed so that every page plays its entrance. */}
          <div key={pathname} className="animate-fade-up [animation-fill-mode:backwards]">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
