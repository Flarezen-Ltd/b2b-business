"use client";

import { Lock } from "lucide-react";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/shared/button-link";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/loading";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { useCompany } from "./queries";

/** A console page that only exists once the company has been approved. */
export function ActiveGate({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const company = useCompany();
  if (company.isPending) return <PageSkeleton />;
  if (company.isError) return <ErrorState error={company.error} onRetry={() => company.refetch()} />;

  const active = company.data?.status === "active";
  return (
    <>
      <PageHeader title={title} description={description} actions={active ? actions : undefined} />
      {active ? (
        children
      ) : (
        <Card>
          <EmptyState
            icon={Lock}
            title="Available after approval"
            description="Once your company is verified and active, this page shows up with your live data."
            action={<ButtonLink href="/provider/company">Go to company</ButtonLink>}
          />
        </Card>
      )}
    </>
  );
}
