"use client";

import { Stagger } from "@/components/shared/motion";
import { LifeBuoy, Mail, Package, Server, ShieldCheck, UserCog } from "lucide-react";
import { useBrand } from "@/components/providers/brand-provider";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/shared/stat-card";
import { useMe } from "./queries";
import { useServers } from "@/features/servers/queries";
import { greeting } from "@/lib/utils/greeting";
import { WalletStrip } from "@/features/wallet/wallet-strip";
import { ProfileCard } from "./profile-card";

export function CustomerDashboard() {
  const { data: user } = useMe("customer");
  const servers = useServers();
  const { name, supportEmail } = useBrand();

  const checks = user
    ? [
        { done: Boolean(user.full_name), missing: "your name" },
        { done: Boolean(user.phone_verified_at), missing: "a verified phone" },
        { done: Boolean(user.email_verified_at), missing: "a verified email" },
        { done: Boolean(user.avatar), missing: "a profile picture" },
      ]
    : [];
  const missing = checks.filter((c) => !c.done).map((c) => c.missing);
  const percent = checks.length ? Math.round(((checks.length - missing.length) / checks.length) * 100) : 0;

  return (
    <>
      <div className="mb-6 flex flex-col gap-5 rounded-xl border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <p className="text-sm text-muted-foreground">Welcome to {name}</p>
          <h1 className="text-2xl font-semibold tracking-tight">
            {greeting()}
            {user && `, ${user.full_name.split(" ")[0]}`}
          </h1>
          <p className="max-w-xl text-sm text-muted-foreground">
            {!user
              ? "Loading your account…"
              : missing.length
                ? `Add ${missing.join(" and ")} to complete your profile.`
                : "Your profile is complete. Everything looks good."}
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:w-56">
          {user ? (
            <>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Profile</span>
                <span className="font-medium tabular-nums">{percent}%</span>
              </div>
              <Progress value={percent} aria-label="Profile completeness" />
            </>
          ) : (
            <Skeleton className="h-9 w-full" />
          )}
        </div>
      </div>

      <WalletStrip role="customer" />

      <Stagger className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          href="/customer/packages"
          icon={Package}
          label="Packages"
          value="Browse plans"
          hint="Specs and prices"
        />
        <StatCard
          href="/customer/servers"
          icon={Server}
          label="Servers"
          value={servers.data ? `${servers.data.filter((v) => v.status === "active").length} running` : "Your servers"}
          hint={servers.data ? `${servers.data.length} in total` : "Deploy and manage"}
        />
        <StatCard
          href="/customer/account"
          icon={UserCog}
          label="Profile"
          value="Edit details"
          hint="Name, phone and picture"
        />
        <StatCard
          href="/customer/account"
          icon={ShieldCheck}
          label="Phone"
          value={!user ? null : user.phone_verified_at ? "Verified" : "Unverified"}
          hint={user?.phone ?? ""}
          tone={user?.phone_verified_at ? "success" : "warning"}
        />
      </Stagger>

      <div className="grid items-start gap-5 lg:grid-cols-[1.6fr_1fr]">
        <ProfileCard role="customer" />
        <div className="space-y-5">
          <Card>
            <CardContent>
              <span className="mb-3 grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
                <LifeBuoy className="size-4" />
              </span>
              <h2 className="text-lg font-semibold">Need a hand?</h2>
              {supportEmail ? (
                <>
                  <p className="mt-1 text-sm text-muted-foreground">Our support team is happy to help.</p>
                  <a
                    href={`mailto:${supportEmail}`}
                    className="mt-3 inline-flex max-w-full items-center gap-2 break-all text-sm font-semibold text-primary hover:underline"
                  >
                    <Mail className="size-4 shrink-0" />
                    {supportEmail}
                  </a>
                </>
              ) : (
                <p className="mt-1 text-sm text-muted-foreground">Contact your account manager for help.</p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex gap-3">
              <ShieldCheck className="size-5 shrink-0 text-success" />
              <p className="text-sm text-muted-foreground">
                On a shared computer, remember to sign out when you&apos;re done.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
