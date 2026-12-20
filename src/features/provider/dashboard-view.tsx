"use client";

import { Stagger } from "@/components/shared/motion";
import {
  ArrowRight,
  Building2,
  Check,
  ChevronRight,
  FileCheck2,
  FileUp,
  Globe2,
  Lock,
  Palette,
  Send,
} from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/shared/status-badge";
import { ButtonLink } from "@/components/shared/button-link";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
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
      text: "NID or passport, plus your trade licence.",
      done: submitted || kybChecklist(docs).every((item) => item.done),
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
      <div className="mb-6 flex flex-col gap-5 rounded-xl border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <p className="text-sm text-muted-foreground">
            {greeting()}
            {user && `, ${user.full_name.split(" ")[0]}`}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              {live ? "Your portal is live" : (info?.title ?? "Set up your company")}
            </h1>
            {stage && <StatusBadge status={stage} label={STAGE_INFO[stage].label} />}
          </div>
          <p className="max-w-xl text-sm break-words text-muted-foreground">
            {live
              ? `Customers can sign up at ${portalHost}.`
              : (info?.text ?? "Create your company to begin verification.")}
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-3 sm:w-56">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Setup</span>
            <span className="font-medium tabular-nums">{percent}%</span>
          </div>
          <Progress value={percent} aria-label="Setup progress" />
          {live ? (
            <ButtonLink href={portalUrl(portalHost!)} target="_blank" rel="noopener noreferrer" prefetch={false}>
              Open portal <ArrowRight />
            </ButtonLink>
          ) : (
            <ButtonLink href={steps[current]?.href ?? company_}>
              Continue setup <ArrowRight />
            </ButtonLink>
          )}
        </div>
      </div>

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

      <Card>
        <CardHeader>
          <CardTitle>Setup checklist</CardTitle>
          <CardDescription>{`${completed} of ${required.length} required steps complete`}</CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="divide-y rounded-lg border">
            {steps.map((step, i) => (
              <li key={step.title} aria-current={i === current ? "step" : undefined}>
                <Link
                  href={step.href}
                  className={cn(
                    "group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50",
                    i === current && "bg-primary/5",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-8 shrink-0 place-items-center rounded-full border",
                      step.done && "border-success/30 bg-success/10 text-success",
                      i === current && "border-primary bg-primary text-primary-foreground",
                      !step.done && i !== current && "text-muted-foreground",
                    )}
                  >
                    {step.done ? <Check className="size-4" aria-label="Done" /> : <step.icon className="size-4" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{step.title}</span>
                    <span className="block text-xs text-muted-foreground">{step.text}</span>
                  </span>
                  <ChevronRight className="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                </Link>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </>
  );
}
