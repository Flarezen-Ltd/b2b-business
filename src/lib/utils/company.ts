import type { CompanyDocument, CompanyStage } from "@/types/api";

/**
 * What submitting for review still needs: a personal document and a trade licence that are not rejected
 * and have passed the security check. `checking` marks one that is uploaded and waiting for that check.
 */
export function kybChecklist(docs: CompanyDocument[]) {
  const live = docs.filter(
    (d) => d.status !== "rejected" && d.scan_status !== "quarantined" && d.scan_status !== "rejected",
  );
  const item = (label: string, matches: CompanyDocument[]) => {
    const done = matches.some((d) => d.scan_status === "clean");
    return { label, done, checking: !done && matches.length > 0 };
  };
  return [
    item(
      "Personal document (NID or passport)",
      live.filter((d) => d.category === "personal"),
    ),
    item(
      "Trade licence",
      live.filter((d) => d.type === "trade_license"),
    ),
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
