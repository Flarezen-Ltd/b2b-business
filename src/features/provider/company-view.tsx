"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Building2, Check, Send } from "lucide-react";
import { useState } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
import { PageHeader } from "@/components/ui/page-header";
import { PageSkeleton } from "@/components/ui/spinner";
import { ErrorState } from "@/components/ui/states";
import { useCompany, useDocuments } from "@/hooks/queries";
import { useAppMutation } from "@/hooks/use-app-mutation";
import { companyApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/api/keys";
import { cn } from "@/lib/utils/cn";
import { kybChecklist, STAGE_INFO } from "@/lib/utils/company";
import { formatDate } from "@/lib/utils/format";
import { CreateCompany } from "./create-company";
import { DocumentsPanel } from "./documents-panel";

const TRACK = ["Documents", "In review", "Approved"];

/** Where the company is on the way to approval. */
function StageTracker({ current }: { current: number }) {
  return (
    <ol aria-label="Verification stages" className="flex items-start border-t border-line px-5 py-4">
      {TRACK.map((label, i) => (
        <li
          key={label}
          aria-current={i === current ? "step" : undefined}
          className="relative flex flex-1 flex-col items-center gap-2 text-center"
        >
          {i > 0 && (
            <span aria-hidden className="absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2 bg-surface-2">
              {i <= current && (
                <span className="block h-full origin-left animate-[grow-x_0.6s_ease-out_backwards] bg-brand-gradient" />
              )}
            </span>
          )}
          <span
            className={cn(
              "relative z-10 grid size-8 place-items-center rounded-full border border-line bg-surface text-xs font-semibold text-muted",
              i <= current && "border-transparent bg-brand-gradient text-brand-fg",
              i === current && "animate-pulse-ring",
            )}
          >
            {i < current ? <Check className="size-4 animate-pop" aria-label="Done" /> : i + 1}
          </span>
          <span className={cn("text-xs font-medium", i > current && "text-muted")}>{label}</span>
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

  return (
    <>
      {header}
      <Card className="mb-5">
        <CardBody className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-gradient text-brand-fg">
            <Building2 className="size-7" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="break-words font-display text-xl font-semibold">{company.data.name}</h2>
              <StatusBadge status={stage} label={STAGE_INFO[stage].label} />
            </div>
            <p className="mt-1 text-sm text-muted">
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
                <p className="mt-1.5 text-center text-xs text-muted">
                  Still needed: {missing.map((item) => item.label).join(", ")}
                </p>
              )}
            </div>
          )}
        </CardBody>
        {stage !== "suspended" && (
          <StageTracker current={stage === "documents" ? 0 : stage === "review" ? 1 : TRACK.length} />
        )}
      </Card>

      <DocumentsPanel />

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
