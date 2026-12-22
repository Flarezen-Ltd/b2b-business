"use client";

import { useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { FullScreenLoader } from "@/components/shared/loading";
import { ErrorState } from "@/components/shared/states";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { UserAvatar } from "@/components/shared/user-avatar";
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
import { NAV, ROLE_LABEL } from "@/config/nav";
import { PasswordForm } from "@/features/account/password-form";
import { useMe } from "@/features/account/queries";
import { SESSION_EXPIRED_EVENT } from "@/lib/api/client";
import { qk } from "@/lib/api/keys";
import { authApi } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { ROLE_LOGIN, type Role } from "@/lib/auth/roles";
import { AppSidebar } from "./app-sidebar";

export function AppShell({ role, defaultOpen, children }: { role: Role; defaultOpen: boolean; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const qc = useQueryClient();
  const me = useMe(role);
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
  if (!me.data) return <FullScreenLoader />;
  if (me.data.must_change_password) {
    return (
      <main id="main" className="grid min-h-dvh place-items-center p-4 sm:p-6">
        <div className="w-full max-w-md space-y-3">
          <PasswordForm
            role={role}
            title="Choose your own password"
            description="Your account was created with a temporary password. Set a new one to continue."
            onChanged={() => qc.invalidateQueries({ queryKey: qk.me(role) })}
          />
          <div className="flex items-center justify-between">
            <ThemeToggle />
            <Button variant="ghost" size="sm" onClick={signOut} loading={loggingOut}>
              Sign out
            </Button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <AppSidebar role={role} />
      <SidebarInset className="isolate min-w-0">
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          <div className="absolute -top-40 -right-40 size-[520px] rounded-full bg-brand-1/10 blur-[120px]" />
          <div className="absolute -bottom-48 left-1/4 size-[460px] rounded-full bg-brand-2/10 blur-[130px]" />
        </div>
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-2 border-b bg-background/75 px-4 backdrop-blur-xl sm:gap-3 sm:px-6">
          <SidebarTrigger className="-ml-1 shrink-0" />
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
            <span className="hidden rounded-full border bg-muted/70 px-3 py-1 text-xs font-medium text-muted-foreground sm:inline">
              {ROLE_LABEL[role]}
            </span>
          )}
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ThemeToggle />
            <Link
              href="/account"
              aria-label={`Account settings for ${me.data.full_name}`}
              className="flex items-center gap-3 rounded-xl border bg-card/70 p-1 transition-all hover:border-brand-1/50 hover:shadow-card sm:pr-3"
            >
              <UserAvatar src={me.data.avatar} name={me.data.full_name} className="size-8 text-xs" />
              <span className="hidden min-w-0 leading-tight md:block">
                <span className="block max-w-36 truncate text-sm font-medium">{me.data.full_name}</span>
                <span className="block max-w-36 truncate text-xs text-muted-foreground">{me.data.email}</span>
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
              {!loggingOut && <LogOut />}
            </Button>
          </div>
        </header>
        <main id="main" className="w-full min-w-0 px-4 py-6 sm:px-6 lg:py-8">
          {/* Keyed so that every page plays its entrance. */}
          <div key={pathname} className="animate-fade-up">
            {children}
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
