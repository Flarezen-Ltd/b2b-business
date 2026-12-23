"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Building2, Check, Send } from "lucide-react";
import { useState } from "react";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { ErrorState } from "@/components/shared/states";
import { useCompany, useDocuments } from "./queries";
import { useAppMutation } from "@/hooks/use-app-mutation";
import { companyApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/api/keys";
import { cn } from "@/lib/utils/cn";
import { kybChecklist, STAGE_INFO } from "@/lib/utils/company";
import { formatDate } from "@/lib/utils/format";
import { CreateCompany } from "./create-company";
import { BillingCard } from "./billing-card";
import { DocumentsPanel } from "./documents-panel";

const TRACK = ["Documents", "In review", "Approved"];

/** Where the company is on the way to approval. */
function StageTracker({ current }: { current: number }) {
  return (
    <ol aria-label="Verification stages" className="flex items-start border-t border-border px-5 py-4">
      {TRACK.map((label, i) => (
        <li
          key={label}
          aria-current={i === current ? "step" : undefined}
          className="relative flex flex-1 flex-col items-center gap-2 text-center"
        >
          {i > 0 && (
            <span aria-hidden className="absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2 bg-muted">
              {i <= current && <span className="block h-full origin-left bg-primary" />}
            </span>
          )}
          <span
            className={cn(
              "relative z-10 grid size-8 place-items-center rounded-full border bg-card text-xs font-semibold text-muted-foreground",
              i <= current && "border-transparent bg-primary text-primary-foreground",
              i === current && "",
            )}
          >
            {i < current ? <Check className="size-4" aria-label="Done" /> : i + 1}
          </span>
          <span className={cn("text-xs font-medium", i > current && "text-muted-foreground")}>{label}</span>
        </li>
      ))}
    </ol>
  );
}

export function CompanyView() {
  const qc = useQueryClient();
  const company = useCompany();
  const documents = useDocuments(Boolean(company.data));
  const [confirming, setConfirming] = useState(false);
  const submit = useAppMutation({
    mutationFn: companyApi.submit,
    successMessage: "Sent for review.",
    onSettled: () => {
      setConfirming(false);
      return qc.invalidateQueries({ queryKey: qk.company });
    },
  });

  const header = <PageHeader title="Company & KYB" description="Verify your business to unlock your own portal." />;

  if (company.isPending) return <PageSkeleton />;
  if (company.isError) return <ErrorState error={company.error} onRetry={() => company.refetch()} />;
  if (!company.data) {
    return (
      <>
        {header}
        <CreateCompany />
      </>
    );
  }

  const { stage } = company.data;
  const canSubmit = stage === "documents";
  const checklist = kybChecklist(documents.data ?? []);
  const missing = checklist.filter((item) => !item.done);
  const needed = missing.filter((item) => !item.checking);

  return (
    <>
      {header}
      <Card className="mb-5">
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Building2 className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="break-words text-xl font-semibold">{company.data.name}</h2>
              <StatusBadge status={stage} label={STAGE_INFO[stage].label} />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {STAGE_INFO[stage].text}
              {company.data.submitted_at && ` Submitted ${formatDate(company.data.submitted_at)}.`}
            </p>
          </div>
          {canSubmit && (
            <div className="shrink-0">
              <Button className="w-full" disabled={missing.length > 0} onClick={() => setConfirming(true)}>
                <Send className="size-4" />
                Submit for review
              </Button>
              {missing.length > 0 && (
                <p className="mt-1.5 text-center text-xs text-muted-foreground">
                  {needed.length
                    ? `Still needed: ${needed.map((item) => item.label).join(", ")}`
                    : "Waiting for the security check to finish."}
                </p>
              )}
            </div>
          )}
        </CardContent>
        {stage !== "suspended" && (
          <StageTracker current={stage === "documents" ? 0 : stage === "review" ? 1 : TRACK.length} />
        )}
      </Card>

      <DocumentsPanel />

      <BillingCard company={company.data} />

      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => submit.mutate()}
        title="Submit for review?"
        description="Make sure your documents are clear and complete. Our team will review them and update your status."
        confirmLabel="Submit"
        danger={false}
        loading={submit.isPending}
      />
    </>
  );
}
