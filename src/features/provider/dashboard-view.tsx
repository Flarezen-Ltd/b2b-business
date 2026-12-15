"use client";

import { ArrowRight, Building2, Check, FileCheck2, FileUp, Globe2, Lock, Palette, Send } from "lucide-react";
import Link from "next/link";
import { ProgressRing } from "@/components/motion/progress-ring";
import { StatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { HeroBanner } from "@/components/ui/hero-banner";
import { PageSkeleton } from "@/components/ui/spinner";
import { ErrorState } from "@/components/ui/states";
import { StatTile } from "@/components/ui/stat-tile";
import { useBrandSettings, useCompany, useDocuments, useMe } from "@/hooks/queries";
import { cn } from "@/lib/utils/cn";
import { STAGE_INFO } from "@/lib/utils/company";
import { greeting } from "@/lib/utils/greeting";
import { PackagesPrompt } from "@/features/packages/packages-prompt";
import { WalletStrip } from "@/features/wallet/wallet-strip";

/**
 * A `*.localhost` portal (development) is served on the same port as this console. A real domain is
 * served by the reverse proxy over https, so it takes no port.
 */
function portalUrl(hostname: string) {
  if (/(^|\.)localhost$/i.test(hostname)) {
    const { port } = window.location;
    return `http://${hostname}${port ? `:${port}` : ""}`;
  }
  return `https://${hostname}`;
}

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
  const live = stage === "active" && domain?.status === "verified";

  const company_ = "/provider/company";
  const brand_ = "/provider/brand";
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
      text: "Passport, national ID or trade licence.",
      done: submitted || docs.some((d) => d.status !== "rejected"),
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
      icon: Globe2,
      title: "Connect your domain",
      text: "Add the DNS records and verify.",
      done: domain?.status === "verified",
      href: brand_,
    },
    {
      icon: Palette,
      title: "Add your branding",
      text: "Name, logo, colour and support email.",
      done: Boolean(branding?.logo || branding?.portal_name),
      href: brand_,
    },
  ];
  const completed = steps.filter((s) => s.done).length;
  const current = steps.findIndex((s) => !s.done);
  const percent = Math.round((completed / steps.length) * 100);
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
        <p className="text-sm font-medium text-muted">
          {greeting()}
          {user && `, ${user.full_name.split(" ")[0]}`}{" "}
          <span aria-hidden className="inline-block origin-[70%_80%] animate-wave">
            👋
          </span>
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-4xl">
          {live ? "Your portal is live" : (info?.title ?? "Set up your company")}
        </h1>
        <p className="mt-2 max-w-xl break-words text-sm text-muted">
          {live
            ? `Customers can sign up at ${domain.hostname}.`
            : (info?.text ?? "Create your company to begin verification.")}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {live ? (
            <ButtonLink href={portalUrl(domain.hostname)} target="_blank" rel="noopener noreferrer" prefetch={false}>
              Open portal <ArrowRight className="size-4" />
            </ButtonLink>
          ) : (
            <ButtonLink href={steps[current]?.href ?? company_}>
              Continue setup <ArrowRight className="size-4" />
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

      <div className="mb-5 grid gap-4 stagger sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          href={company_}
          icon={Building2}
          label="Company"
          value={company.data?.name ?? "Not created"}
          hint={info?.label ?? "Start here"}
          tone={stage === "active" ? "success" : stage === "suspended" ? "danger" : "brand"}
        />
        <StatTile
          href={company_}
          icon={FileUp}
          label="Documents"
          value={documents.data ? `${docs.length} uploaded` : company.data ? "…" : "None"}
          hint={rejected ? `${rejected} rejected — needs attention` : `${approved} approved`}
          tone={rejected ? "danger" : approved ? "success" : "brand"}
        />
        <StatTile
          href={brand_}
          icon={locked ? Lock : Globe2}
          label="Domain"
          value={locked ? "Locked" : (domain?.hostname ?? "Not connected")}
          hint={
            locked ? "Opens after approval" : domain?.status === "verified" ? "DNS verified" : "Waiting for DNS records"
          }
          tone={locked ? "neutral" : domain?.status === "verified" ? "success" : "warning"}
        />
        <StatTile
          href={brand_}
          icon={locked ? Lock : Palette}
          label="Branding"
          value={locked ? "Locked" : (branding?.portal_name ?? "Not set")}
          hint={locked ? "Opens after approval" : `${brandingCount} of 4 details added`}
          tone={locked ? "neutral" : brandingCount === 4 ? "success" : "brand"}
        />
      </div>

      <Card className="reveal">
        <CardHeader title="Setup journey" description={`${completed} of ${steps.length} steps complete`} />
        <CardBody>
          <div aria-hidden className="mb-5 flex gap-1.5">
            {steps.map((step, i) => (
              <span key={step.title} className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                {step.done && (
                  <span
                    className="block h-full origin-left animate-[grow-x_0.5s_ease-out_backwards] bg-brand-gradient"
                    style={{ animationDelay: `${200 + i * 110}ms` }}
                  />
                )}
              </span>
            ))}
          </div>
          <ol className="grid gap-3 stagger sm:grid-cols-2 lg:grid-cols-3">
            {steps.map((step, i) => (
              <li key={step.title} aria-current={i === current ? "step" : undefined}>
                <Link
                  href={step.href}
                  className={cn(
                    "group relative flex h-full gap-3 overflow-hidden rounded-2xl border border-line p-4 spotlight lift",
                    i === current && "border-brand-1/60 bg-brand-1/5",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-10 shrink-0 place-items-center rounded-xl transition-transform duration-300 group-hover:scale-110",
                      step.done ? "bg-success/12 text-success" : "bg-surface-2 text-muted",
                      i === current && "animate-pulse-ring bg-brand-gradient text-brand-fg",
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
                    <span className="block text-xs text-muted">{step.text}</span>
                  </span>
                  <span
                    aria-hidden
                    className="absolute right-3 top-2 font-display text-3xl font-bold text-fg/5 transition-colors group-hover:text-brand-1/25"
                  >
                    {i + 1}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </CardBody>
      </Card>
    </>
  );
}
