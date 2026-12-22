"use client";

import { Stagger } from "@/components/shared/motion";
import { ArrowRight, Building2, Check, FileCheck2, FileUp, Globe2, Lock, Palette, Send } from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/shared/status-badge";
import { ButtonLink } from "@/components/shared/button-link";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { ProgressRing } from "@/components/motion/progress-ring";
import { HeroBanner } from "@/components/shared/hero-banner";
import { PageSkeleton } from "@/components/shared/loading";
import { ErrorState } from "@/components/shared/states";
import { StatCard } from "@/components/shared/stat-card";
import { useBrandSettings, useCompany, useDocuments } from "./queries";
import { useMe } from "@/features/account/queries";
import { cn } from "@/lib/utils/cn";
import { kybChecklist, STAGE_INFO } from "@/lib/utils/company";
import { greeting } from "@/lib/utils/greeting";
import { portalUrl } from "@/lib/utils/portal";
import { PackagesPrompt } from "@/features/packages/packages-prompt";
import { WalletStrip } from "@/features/wallet/wallet-strip";

export function ProviderDashboard() {
  const { data: user } = useMe("provider");
  const company = useCompany();
  const stage = company.data?.stage ?? null;
  const documents = useDocuments(Boolean(company.data));
  const brand = useBrandSettings(stage === "active");

  if (company.isPending) return <PageSkeleton />;
  if (company.isError) return <ErrorState error={company.error} onRetry={() => company.refetch()} />;

  const docs = documents.data ?? [];
  const domain = brand.data?.domain;
  const branding = brand.data?.branding;
  const submitted = stage === "review" || stage === "active" || stage === "suspended";
  // The free `{slug}` address works as soon as the company is active; a verified domain replaces it.
  const portalHost = domain?.status === "verified" ? domain.hostname : (brand.data?.slug_host ?? null);
  const live = stage === "active" && Boolean(portalHost);

  const company_ = "/company";
  const brand_ = "/brand";
  const steps = [
    {
      icon: Building2,
      title: "Create your company",
      text: "Tell us your business name.",
      done: Boolean(company.data),
      href: company_,
    },
    {
      icon: FileUp,
      title: "Upload documents",
      text: "NID or passport, plus your trade licence.",
      done: submitted || kybChecklist(docs).every((item) => item.done || item.checking),
      href: company_,
    },
    {
      icon: Send,
      title: "Submit for review",
      text: "Our team verifies your business.",
      done: submitted,
      href: company_,
    },
    {
      icon: FileCheck2,
      title: "Get approved",
      text: "Unlocks your domain and branding.",
      done: stage === "active",
      href: company_,
    },
    {
      icon: Palette,
      title: "Add your branding",
      text: "Name, logo, colour and support email.",
      done: Boolean(branding?.logo || branding?.portal_name),
      href: brand_,
    },
    {
      icon: Globe2,
      title: "Connect your domain (optional)",
      text: "Your free portal address already works.",
      done: domain?.status === "verified",
      href: brand_,
      isOptional: true,
    },
  ];
  const required = steps.filter((s) => !s.isOptional);
  const completed = required.filter((s) => s.done).length;
  const current = steps.findIndex((s) => !s.done && !s.isOptional);
  const percent = Math.round((completed / required.length) * 100);
  const info = stage ? STAGE_INFO[stage] : null;

  const approved = docs.filter((d) => d.status === "approved").length;
  const rejected = docs.filter((d) => d.status === "rejected").length;
  const locked = company.data?.status !== "active";
  const brandingCount = [branding?.portal_name, branding?.logo, branding?.brand_color, branding?.support_email].filter(
    Boolean,
  ).length;

  return (
    <>
      <HeroBanner aside={<ProgressRing percent={percent} label="Setup progress" className="self-center" />}>
        <p className="text-sm font-medium text-muted-foreground">
          {greeting()}
          {user && `, ${user.full_name.split(" ")[0]}`}{" "}
          <span aria-hidden className="inline-block origin-[70%_80%] animate-wave">
            👋
          </span>
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight wrap-anywhere sm:text-4xl">
          {live ? "Your portal is live" : (info?.title ?? "Set up your company")}
        </h1>
        <p className="mt-2 max-w-xl text-sm break-words text-muted-foreground">
          {live
            ? `Customers can sign up at ${portalHost}.`
            : (info?.text ?? "Create your company to begin verification.")}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {live ? (
            <ButtonLink href={portalUrl(portalHost!)} target="_blank" rel="noopener noreferrer" prefetch={false}>
              Open portal <ArrowRight />
            </ButtonLink>
          ) : (
            <ButtonLink href={steps[current]?.href ?? company_}>
              Continue setup <ArrowRight />
            </ButtonLink>
          )}
          {stage && <StatusBadge status={stage} label={STAGE_INFO[stage].label} />}
        </div>
      </HeroBanner>

      {stage === "active" && (
        <>
          <PackagesPrompt />
          <WalletStrip role="provider" />
        </>
      )}

      <Stagger className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          href={company_}
          icon={Building2}
          label="Company"
          value={company.data?.name ?? "Not created"}
          hint={info?.label ?? "Start here"}
          tone={stage === "active" ? "success" : stage === "suspended" ? "danger" : "brand"}
        />
        <StatCard
          href={company_}
          icon={FileUp}
          label="Documents"
          value={documents.data ? `${docs.length} uploaded` : company.data ? null : "None"}
          hint={rejected ? `${rejected} rejected — needs attention` : `${approved} approved`}
          tone={rejected ? "danger" : approved ? "success" : "brand"}
        />
        <StatCard
          href={brand_}
          icon={locked ? Lock : Globe2}
          label="Domain"
          value={locked ? "Locked" : (domain?.hostname ?? "Not connected")}
          hint={
            locked ? "Opens after approval" : domain?.status === "verified" ? "DNS verified" : "Waiting for DNS records"
          }
          tone={locked ? "neutral" : domain?.status === "verified" ? "success" : "warning"}
        />
        <StatCard
          href={brand_}
          icon={locked ? Lock : Palette}
          label="Branding"
          value={locked ? "Locked" : branding?.portal_name || "Not set"}
          hint={locked ? "Opens after approval" : `${brandingCount} of 4 details added`}
          tone={locked ? "neutral" : brandingCount === 4 ? "success" : "brand"}
        />
      </Stagger>

      <Card className="reveal">
        <CardHeader>
          <CardTitle>Setup journey</CardTitle>
          <CardDescription>{`${completed} of ${required.length} required steps complete`}</CardDescription>
        </CardHeader>
        <CardContent>
          <div aria-hidden className="mb-5 flex gap-1.5">
            {required.map((step, i) => (
              <span key={step.title} className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                {step.done && (
                  <span
                    className="bg-brand-gradient block h-full origin-left animate-[grow-x_0.5s_ease-out_backwards]"
                    style={{ animationDelay: `${200 + i * 110}ms` }}
                  />
                )}
              </span>
            ))}
          </div>
          <ol className="stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {steps.map((step, i) => (
              <li key={step.title} aria-current={i === current ? "step" : undefined}>
                <Link
                  href={step.href}
                  className={cn(
                    "group spotlight lift relative flex h-full gap-3 overflow-hidden rounded-2xl border p-4",
                    i === current && "border-brand-1/60 bg-brand-1/5",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-10 shrink-0 place-items-center rounded-xl transition-transform duration-300 group-hover:scale-110",
                      step.done ? "bg-success/12 text-success" : "bg-muted text-muted-foreground",
                      i === current && "bg-brand-gradient animate-pulse-ring text-brand-fg",
                    )}
                  >
                    {step.done ? (
                      <Check className="size-5 animate-pop" aria-label="Done" />
                    ) : (
                      <step.icon className="size-5" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{step.title}</span>
                    <span className="block text-xs text-muted-foreground">{step.text}</span>
                  </span>
                  <span
                    aria-hidden
                    className="absolute top-2 right-3 font-display text-3xl font-bold text-foreground/5 transition-colors group-hover:text-brand-1/25"
                  >
                    {i + 1}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </>
  );
}
