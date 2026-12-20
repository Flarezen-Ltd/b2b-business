"use client";

import { LifeBuoy, Mail, Package, Server, ShieldCheck, UserCog } from "lucide-react";
import { ProgressRing } from "@/components/motion/progress-ring";
import { useBrand } from "@/components/providers/brand-provider";
import { Card, CardBody } from "@/components/ui/card";
import { HeroBanner } from "@/components/ui/hero-banner";
import { Skeleton } from "@/components/ui/spinner";
import { StatTile } from "@/components/ui/stat-tile";
import { useMe, useServers } from "@/hooks/queries";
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
          user ? (
            <ProgressRing percent={percent} label="Profile completeness" className="self-center" />
          ) : (
            <Skeleton className="size-32 self-center rounded-full" />
          )
        }
      >
        <p className="text-sm font-medium text-muted">Welcome to {name}</p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-4xl">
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
        <p className="mt-2 max-w-xl text-sm text-muted">
          {!user
            ? "Loading your account…"
            : missing.length
              ? `Add ${missing.join(" and ")} to complete your profile.`
              : "Your profile is complete. Everything looks good."}
        </p>
      </HeroBanner>

      <WalletStrip role="customer" />

      <div className="mb-5 grid gap-4 stagger sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          href="/customer/packages"
          icon={Package}
          label="Packages"
          value="Browse plans"
          hint="Specs and prices"
        />
        <StatTile
          href="/customer/servers"
          icon={Server}
          label="Servers"
          value={servers.data ? `${servers.data.filter((v) => v.status === "active").length} running` : "Your servers"}
          hint={servers.data ? `${servers.data.length} in total` : "Deploy and manage"}
        />
        <StatTile
          href="/customer/account"
          icon={UserCog}
          label="Profile"
          value="Edit details"
          hint="Name, phone and picture"
        />
        <StatTile
          href="/customer/account"
          icon={ShieldCheck}
          label="Phone"
          value={!user ? "…" : user.phone_verified_at ? "Verified" : "Unverified"}
          hint={user?.phone ?? ""}
          tone={user?.phone_verified_at ? "success" : "warning"}
        />
      </div>

      <div className="grid items-start gap-5 reveal lg:grid-cols-[1.6fr_1fr]">
        <ProfileCard role="customer" />
        <div className="space-y-5">
          <Card>
            <CardBody>
              <span className="mb-3 grid size-11 animate-float place-items-center rounded-xl bg-brand-1/10 text-brand-ink [animation-duration:5s]">
                <LifeBuoy className="size-5" />
              </span>
              <h2 className="font-display text-lg font-semibold">Need a hand?</h2>
              {supportEmail ? (
                <>
                  <p className="mt-1 text-sm text-muted">Our support team is happy to help.</p>
                  <a
                    href={`mailto:${supportEmail}`}
                    className="mt-3 inline-flex max-w-full items-center gap-2 break-all text-sm font-semibold text-brand-ink hover:underline"
                  >
                    <Mail className="size-4 shrink-0" />
                    {supportEmail}
                  </a>
                </>
              ) : (
                <p className="mt-1 text-sm text-muted">Contact your account manager for help.</p>
              )}
            </CardBody>
          </Card>
          <Card>
            <CardBody className="flex gap-3">
              <ShieldCheck className="size-5 shrink-0 text-success" />
              <p className="text-sm text-muted">On a shared computer, remember to sign out when you&apos;re done.</p>
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
