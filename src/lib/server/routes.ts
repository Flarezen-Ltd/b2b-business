import "server-only";
import { AUTH_BASE, type Role } from "@/lib/auth/roles";
import type { Audience } from "./upstream";

export interface RouteRule {
  pattern: RegExp;
  method: "GET" | "POST" | "DELETE";
  audience: Audience;
  /** Session required to call it; undefined = public. */
  role?: Role;
  /** Auth endpoints get a much stricter rate limit. */
  sensitive?: boolean;
  /** A successful response carries JWTs that are moved into httpOnly cookies. */
  issues?: Role;
  logout?: boolean;
  /** Query parameters passed on to the API; any other is dropped. */
  query?: readonly string[];
}

const rule = (
  method: RouteRule["method"],
  path: string,
  audience: Audience,
  extra: Partial<RouteRule> = {},
): RouteRule => ({
  method,
  audience,
  pattern: new RegExp(`^${path}$`),
  ...extra,
});

/** `refresh-token` is deliberately absent: only the BFF calls it, the browser never holds a token. */
const auth = (role: Role, audience: Audience) => {
  const base = AUTH_BASE[role];
  return [
    rule("POST", `${base}/register`, audience, { sensitive: true }),
    rule("POST", `${base}/verify-otp`, audience, {
      sensitive: true,
      issues: role,
    }),
    rule("POST", `${base}/resend-otp`, audience, { sensitive: true }),
    rule("POST", `${base}/login`, audience, { sensitive: true, issues: role }),
    rule("POST", `${base}/logout`, audience, { role, logout: true }),
    rule("GET", `${base}/get-profile`, audience, { role }),
    rule("POST", `${base}/send-email-otp`, audience, { role }),
    rule("POST", `${base}/verify-email`, audience, { role }),
    rule("POST", `${base}/update-profile`, audience, { role }),
    // Ends every session and answers with fresh tokens for this device.
    rule("POST", `${base}/change-password`, audience, {
      role,
      sensitive: true,
      issues: role,
    }),
    rule("POST", `${base}/forgot-password`, audience, { sensitive: true }),
    rule("POST", `${base}/reset-password`, audience, { sensitive: true }),
  ];
};

const owner = (method: RouteRule["method"], path: string) =>
  rule(method, `provider/${path}`, "provider", { role: "provider" });

const customer = (method: RouteRule["method"], path: string) =>
  rule(method, `reseller/${path}`, "tenant", { role: "customer" });

const PACKAGE_QUERY = ["processor", "region"] as const;
const LEDGER_QUERY = ["customer", "start", "end", "type", "status", "q", "page"] as const;
const CUSTOMER_VM_QUERY = ["q", "customer", "status", "cycle", "region", "auto_renew", "own", "start", "end"] as const;
const LOG_QUERY = ["customer", "kind", "status", "q", "start", "end"] as const;

/**
 * Allow-list of the documented endpoints. Anything else is rejected, so the BFF can never be
 * used as an open relay. Paths are relative to the API's `/api/` prefix.
 */
export const ROUTES: RouteRule[] = [
  rule("GET", "provider/get-platform-branding", "provider"),
  ...auth("provider", "provider"),
  owner("POST", "create-company"),
  owner("GET", "get-company"),
  owner("GET", "document-types"),
  owner("POST", "upload-document"),
  owner("GET", "document-status"),
  owner("DELETE", "delete-document/\\d{1,18}"),
  owner("GET", "download-document/\\d{1,18}"),
  owner("POST", "submit-for-review"),
  owner("GET", "get-brand"),
  owner("POST", "set-domain"),
  owner("POST", "verify-domain"),
  owner("POST", "set-slug"),
  owner("POST", "update-branding"),
  owner("POST", "deposit-funds"),
  owner("GET", "get-balance"),
  owner("GET", "list-deposits"),
  owner("GET", "list-transactions"),
  rule("GET", "provider/list-customer-deposits", "provider", { role: "provider", query: ["status"] }),
  owner("POST", "approve-customer-deposit/\\d{1,18}"),
  owner("POST", "reject-customer-deposit/\\d{1,18}"),
  owner("GET", "get-discount"),
  rule("GET", "provider/list-customer-vms", "provider", { role: "provider", query: CUSTOMER_VM_QUERY }),
  rule("GET", "provider/list-upcoming-renewals", "provider", { role: "provider", query: ["days", "start", "end"] }),
  rule("GET", "provider/get-ledger", "provider", { role: "provider", query: LEDGER_QUERY }),
  rule("GET", "provider/list-invoices", "provider", { role: "provider", query: ["vm", "start", "end"] }),
  rule("GET", "provider/list-customer-invoices", "provider", {
    role: "provider",
    query: ["vm", "customer", "start", "end"],
  }),
  owner("GET", "get-invoice/\\d{1,18}"),
  owner("POST", "update-billing-details"),
  owner("GET", "list-customers"),
  owner("POST", "create-customer"),
  owner("POST", "resend-invite/\\d{1,18}"),
  owner("POST", "delete-invite/\\d{1,18}"),
  owner("POST", "suspend-customer/\\d{1,18}"),
  owner("POST", "close-customer/\\d{1,18}"),
  owner("POST", "reactivate-customer/\\d{1,18}"),
  owner("POST", "set-auto-renew/\\d{1,18}"),
  owner("POST", "set-customer-auto-renew/\\d{1,18}"),
  owner("POST", "deploy-customer-vm/\\d{1,18}"),
  owner("POST", "deploy-vm"),
  owner("GET", "get-customer/\\d{1,18}"),
  owner("GET", "get-vm/\\d{1,18}"),
  owner("GET", "get-vm-status/\\d{1,18}"),
  owner("GET", "get-vm-password/\\d{1,18}"),
  owner("POST", "reset-vm-password/\\d{1,18}"),
  owner("POST", "power-vm/\\d{1,18}"),
  owner("POST", "rebuild-vm/\\d{1,18}"),
  owner("POST", "suspend-vm/\\d{1,18}"),
  owner("POST", "cancel-vm/\\d{1,18}"),
  rule("GET", "provider/get-sales-report", "provider", { role: "provider", query: ["start", "end"] }),
  owner("GET", "list-os-images"),
  rule("GET", "provider/list-email-logs", "provider", { role: "provider", query: LOG_QUERY }),
  rule("GET", "provider/list-sms-logs", "provider", { role: "provider", query: LOG_QUERY }),
  rule("GET", "provider/list-audit-logs", "provider", {
    role: "provider",
    query: ["customer", "vm", "event", "q", "start", "end"],
  }),
  owner("GET", "get-email-log/\\d{1,18}"),
  rule("GET", "provider/list-packages", "provider", { role: "provider", query: PACKAGE_QUERY }),
  owner("POST", "enable-package"),
  owner("POST", "update-package/\\d{1,18}"),
  owner("POST", "disable-package/\\d{1,18}"),

  ...auth("customer", "tenant"),
  rule("POST", "reseller/auth/accept-invite", "tenant", { sensitive: true }),
  customer("POST", "deposit-funds"),
  customer("GET", "get-balance"),
  customer("GET", "list-deposits"),
  customer("GET", "list-transactions"),
  rule("GET", "reseller/list-invoices", "tenant", { role: "customer", query: ["vm", "start", "end"] }),
  customer("GET", "get-invoice/\\d{1,18}"),
  rule("GET", "reseller/list-packages", "tenant", { role: "customer", query: PACKAGE_QUERY }),
  customer("GET", "list-os-images"),
  customer("GET", "list-vms"),
  customer("GET", "get-vm/\\d{1,18}"),
  customer("GET", "get-vm-status/\\d{1,18}"),
  customer("POST", "cancel-vm/\\d{1,18}"),
  customer("POST", "set-auto-renew/\\d{1,18}"),
  customer("POST", "deploy-vm"),
  customer("POST", "pay-vm/\\d{1,18}"),
  customer("POST", "set-account-auto-renew"),
  customer("GET", "get-vm-password/\\d{1,18}"),
  customer("POST", "reset-vm-password/\\d{1,18}"),
  customer("POST", "power-vm/\\d{1,18}"),
  customer("POST", "rebuild-vm/\\d{1,18}"),
  rule("GET", "get-branding", "tenant"),
];
