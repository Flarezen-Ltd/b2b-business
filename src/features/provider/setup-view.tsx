"use client";

import { ArrowRight, Check, ChevronRight } from "lucide-react";
import Link from "next/link";
import { ButtonLink } from "@/components/shared/button-link";
import { PageHeader } from "@/components/shared/page-header";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils/cn";
import { kybChecklist, STAGE_INFO } from "@/lib/utils/company";
import type { CompanyStage } from "@/types/api";
import { useDocuments } from "./queries";

/** The dashboard until the company is approved: only what is left to do. */
export function SetupView({ stage }: { stage: CompanyStage | null }) {
  const documents = useDocuments(stage !== null);
  const docs = documents.data ?? [];
  const rejected = docs.filter((d) => d.status === "rejected").length;
  const info = stage ? STAGE_INFO[stage] : null;
  const submitted = stage === "review" || stage === "suspended";
  const steps = [
    { title: "Create your company", text: "Tell us your business name.", done: stage !== null },
    {
      title: "Upload documents",
      text:
        rejected && !submitted
          ? `${rejected} rejected. Open it to see why and upload again.`
          : "NID or passport, plus your trade licence.",
      done: submitted || (stage !== null && kybChecklist(docs).every((item) => item.done || item.checking)),
    },
    { title: "Submit for review", text: "Our team verifies your business.", done: submitted },
    {
      title: "Get approved",
      text: "Your portal goes live, and you can add your branding and choose what to sell.",
      done: stage === "suspended",
    },
  ];
  const done = steps.filter((s) => s.done).length;
  const current = steps.findIndex((s) => !s.done);

  return (
    <div className="max-w-3xl">
      <PageHeader
        title={info?.title ?? "Set up your company"}
        description={info?.text ?? "Create your company to begin verification."}
        actions={
          stage !== "review" &&
          stage !== "suspended" && (
            <ButtonLink href="/company">
              Continue setup <ArrowRight />
            </ButtonLink>
          )
        }
      />
      <section aria-label="Setup steps" className="overflow-hidden rounded-xl border bg-card">
        <div className="space-y-2 border-b p-4 sm:p-5">
          <p className="text-sm font-medium">
            {done} of {steps.length} steps done
          </p>
          <Progress value={(done / steps.length) * 100} aria-label="Setup progress" />
        </div>
        <ol className="divide-y">
          {steps.map((step, i) => (
            <li key={step.title} aria-current={i === current ? "step" : undefined}>
              <Link
                href="/company"
                className="flex items-center gap-4 px-4 py-4 outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset sm:px-5"
              >
                <span
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold tabular-nums",
                    step.done && "border-transparent bg-success/10 text-success",
                    i === current && "border-transparent bg-primary text-primary-foreground",
                    !step.done && i !== current && "text-muted-foreground",
                  )}
                >
                  {step.done ? <Check className="size-4" aria-label="Done" /> : i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{step.title}</span>
                  <span className="block text-sm text-muted-foreground">{step.text}</span>
                </span>
                <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
