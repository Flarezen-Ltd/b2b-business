"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { FullScreenLoader } from "@/components/shared/loading";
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
import { Separator } from "@/components/ui/separator";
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
      <AppSidebar role={role} user={me.data} onSignOut={signOut} signingOut={loggingOut} />
      <SidebarInset>
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 rounded-t-xl border-b bg-background/80 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-1 data-[orientation=vertical]:h-4" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem className="hidden sm:block">{ROLE_LABEL[role]}</BreadcrumbItem>
              {section && (
                <>
                  <BreadcrumbSeparator className="hidden sm:block" />
                  <BreadcrumbItem>
                    {isSubpage ? (
                      <BreadcrumbLink asChild>
                        <Link href={section.href}>{section.label}</Link>
                      </BreadcrumbLink>
                    ) : (
                      <BreadcrumbPage>{section.label}</BreadcrumbPage>
                    )}
                  </BreadcrumbItem>
                </>
              )}
              {isSubpage && (
                <>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbPage>Details</BreadcrumbPage>
                  </BreadcrumbItem>
                </>
              )}
            </BreadcrumbList>
          </Breadcrumb>
          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-7xl min-w-0 px-4 py-6 sm:px-6 lg:py-8">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
