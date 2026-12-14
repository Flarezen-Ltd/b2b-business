"use client";

import { Lock } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { PageSkeleton } from "@/components/ui/spinner";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { useBrandSettings, useCompany } from "@/hooks/queries";
import { BrandingCard } from "./branding-card";
import { DomainCard } from "./domain-card";

export function BrandView() {
  const company = useCompany();
  const active = company.data?.status === "active";
  const brand = useBrandSettings(active);
  const header = <PageHeader title="Brand & domain" description="Make the customer portal yours." />;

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
            action={<ButtonLink href="/provider/company">Go to company</ButtonLink>}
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
      <div className="space-y-5 stagger">
        <DomainCard domain={brand.data.domain} />
        <BrandingCard branding={brand.data.branding ?? {}} hostname={brand.data.domain?.hostname} />
      </div>
    </>
  );
}
