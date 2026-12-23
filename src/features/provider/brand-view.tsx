"use client";

import { Lock } from "lucide-react";
import { ButtonLink } from "@/components/shared/button-link";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { useBrandSettings, useCompany } from "./queries";
import { BrandingCard } from "./branding-card";
import { InvoiceDesignCard } from "./invoice-design-card";
import { DomainCard } from "./domain-card";
import { PortalCard } from "./portal-card";

export function BrandView() {
  const company = useCompany();
  const active = company.data?.status === "active";
  const brand = useBrandSettings(active);
  const header = (
    <PageHeader title="Brand & domain" description="Your portal address, your own domain and your branding." />
  );

  if (company.isPending) return <PageSkeleton />;
  if (company.isError) return <ErrorState error={company.error} onRetry={() => company.refetch()} />;

  if (!active) {
    return (
      <>
        {header}
        <Card>
          <EmptyState
            icon={Lock}
            title="Available after approval"
            description="Once your company is verified and active, you can connect a domain and add your branding."
            action={<ButtonLink href="/company">Go to company</ButtonLink>}
          />
        </Card>
      </>
    );
  }

  if (brand.isPending) return <PageSkeleton />;
  if (brand.isError) return <ErrorState error={brand.error} onRetry={() => brand.refetch()} />;

  return (
    <>
      {header}
      <div className="space-y-5">
        {(brand.data.slug !== undefined || brand.data.slug_host !== undefined) && (
          <PortalCard
            slug={brand.data.slug ?? null}
            slugHost={brand.data.slug_host ?? null}
            domain={brand.data.domain}
          />
        )}
        <DomainCard domain={brand.data.domain} />
        <BrandingCard
          branding={brand.data.branding ?? {}}
          hostname={brand.data.domain?.hostname ?? brand.data.slug_host ?? undefined}
        />
        {company.data && <InvoiceDesignCard branding={brand.data.branding ?? {}} company={company.data} />}
      </div>
    </>
  );
}
