"use client";

import { Stagger } from "@/components/shared/motion";
import { LifeBuoy, Mail, Package, Server, ShieldCheck, UserCog } from "lucide-react";
import { useBrand } from "@/components/providers/brand-provider";
import { Card, CardContent } from "@/components/ui/card";
import { ProgressRing } from "@/components/motion/progress-ring";
import { HeroBanner } from "@/components/shared/hero-banner";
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
      <HeroBanner
        aside={
          !user ? (
            <Skeleton className="size-32 self-center rounded-full" />
          ) : missing.length > 0 ? (
            <ProgressRing percent={percent} label="Profile completeness" className="self-center" />
          ) : undefined
        }
      >
        <p className="text-sm font-medium text-muted-foreground">Welcome to {name}</p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight wrap-anywhere sm:text-4xl">
          {greeting()}
          {user && (
            <>
              , <span className="text-brand-gradient">{user.full_name.split(" ")[0]}</span>
            </>
          )}{" "}
          <span aria-hidden className="inline-block origin-[70%_80%] animate-wave">
            👋
          </span>
        </h1>
        {(!user || missing.length > 0) && (
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            {!user ? "Loading your account…" : `Add ${missing.join(" and ")} to complete your profile.`}
          </p>
        )}
      </HeroBanner>

      <WalletStrip role="customer" />

      <Stagger className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard href="/packages" icon={Package} label="Packages" value="Browse plans" hint="Specs and prices" />
        <StatCard
          href="/services"
          icon={Server}
          label="Servers"
          value={servers.data ? `${servers.data.filter((v) => v.status === "active").length} running` : "Your servers"}
          hint={servers.data ? `${servers.data.length} in total` : "Deploy and manage"}
        />
        <StatCard href="/account" icon={UserCog} label="Profile" value="Edit details" hint="Name, phone and picture" />
        <StatCard
          href="/account"
          icon={ShieldCheck}
          label="Phone"
          value={!user ? null : user.phone_verified_at ? "Verified" : "Unverified"}
          hint={user?.phone ?? ""}
          tone={user?.phone_verified_at ? "success" : "warning"}
        />
      </Stagger>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.6fr_1fr]">
        <ProfileCard role="customer" />
        <div className="space-y-5">
          <Card>
            <CardContent>
              <span className="mb-3 grid size-11 animate-float place-items-center rounded-xl bg-brand-1/10 text-brand-ink [animation-duration:5s]">
                <LifeBuoy className="size-5" />
              </span>
              <h2 className="font-display text-lg font-semibold">Need a hand?</h2>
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
