export interface User {
  id: number;
  email: string;
  full_name: string;
  phone: string | null;
  /** Profile picture URL under /media/avatars/. */
  avatar?: string | null;
  type: "staff" | "reseller" | "customer";
  email_verified_at: string | null;
}

export type Area = "reseller" | "portal" | null;

export interface Branding {
  portal_name?: string | null;
  support_email?: string | null;
  brand_color?: string | null;
  logo?: string | null;
}

export interface SiteContext {
  area: Area;
  local: boolean;
  name: string;
  logo: string | null;
  color: string | null;
  supportEmail: string | null;
}

export type CompanyStatus = "pending" | "active" | "suspended";

/** Onboarding step: upload documents, wait for review, then the final status. */
export type CompanyStage = "documents" | "review" | "active" | "suspended";

export interface Company {
  id: number;
  name: string;
  status: CompanyStatus;
  stage: CompanyStage;
  logo: string | null;
  submitted_at: string | null;
}

export interface DocumentType {
  value: string;
  label: string;
}

export interface CompanyDocument {
  id: number;
  type: "passport" | "nid" | "trade_license" | "other";
  file: string;
  status: "pending" | "approved" | "rejected";
  note: string;
  created_at: string;
}

export interface DnsRecord {
  type: "CNAME" | "TXT";
  name: string;
  value: string;
}

export interface Domain {
  hostname: string;
  status: "pending" | "verified";
  records: DnsRecord[];
  last_checked_at: string | null;
}

export interface DomainCheck extends Domain {
  cname_ok: boolean;
  txt_ok: boolean;
}

export interface Brand {
  domain: Domain | null;
  branding: Branding;
}
