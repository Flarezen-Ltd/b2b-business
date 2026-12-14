import type { CompanyStage } from "@/types/api";

export const STAGE_INFO: Record<CompanyStage, { label: string; title: string; text: string }> = {
  documents: {
    label: "Documents needed",
    title: "Upload your business documents",
    text: "Add at least one document, then send your company for review.",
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
