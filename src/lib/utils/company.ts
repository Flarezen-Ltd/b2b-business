import type { CompanyDocument, CompanyStage } from "@/types/api";

/** What submitting for review still needs: a personal document and a trade licence, neither rejected. */
export function kybChecklist(docs: CompanyDocument[]) {
  const live = docs.filter((d) => d.status !== "rejected");
  return [
    { label: "Personal document (NID or passport)", done: live.some((d) => d.category === "personal") },
    { label: "Trade licence", done: live.some((d) => d.type === "trade_license") },
  ];
}

export const STAGE_INFO: Record<CompanyStage, { label: string; title: string; text: string }> = {
  documents: {
    label: "Documents needed",
    title: "Upload your business documents",
    text: "Add a personal document and your trade licence, then send your company for review.",
  },
  review: {
    label: "In review",
    title: "We're reviewing your company",
    text: "Nothing to do for now. This page updates automatically once a decision is made.",
  },
  active: {
    label: "Active",
    title: "Your company is approved",
    text: "Connect your domain and set up your branding.",
  },
  suspended: {
    label: "Suspended",
    title: "Your company is suspended",
    text: "Brand and domain settings are unavailable. Please contact support.",
  },
};
