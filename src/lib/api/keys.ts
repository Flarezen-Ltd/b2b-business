import type { Role } from "@/lib/auth/roles";

/** Central query-key factory: keeps cache invalidation predictable. */
export const qk = {
  me: (role: Role) => ["me", role] as const,
  company: ["company"] as const,
  documentTypes: ["document-types"] as const,
  documents: ["documents"] as const,
  brand: ["brand"] as const,
  /** Prefix of everything below for one role: invalidate it after money moves. */
  wallet: (role: Role) => ["wallet", role] as const,
  balance: (role: Role) => ["wallet", role, "balance"] as const,
  deposits: (role: Role) => ["wallet", role, "deposits"] as const,
  transactions: (role: Role) => ["wallet", role, "transactions"] as const,
  customerDeposits: ["wallet", "provider", "customer-deposits"] as const,
  invoice: (role: Role, id: number) => ["wallet", role, "invoice", id] as const,
  invoices: (role: Role, filter: object = {}) => ["wallet", role, "invoices", filter] as const,
  customerInvoices: (filter: object = {}) => ["wallet", "provider", "customer-invoices", filter] as const,
  ledger: (filter: object = {}) => ["wallet", "provider", "ledger", filter] as const,
  renewals: (filter: object = {}) => ["wallet", "provider", "renewals", filter] as const,
  /** Under `wallet`: the discount follows from approved deposits. */
  discount: ["wallet", "provider", "discount"] as const,
  catalog: ["packages", "provider"] as const,
  offered: ["packages", "customer"] as const,
  servers: ["servers"] as const,
  server: (id: number) => ["servers", id] as const,
  vmStatus: (id: number) => ["servers", id, "status"] as const,
  customerServers: ["customer-servers"] as const,
  customers: ["customers"] as const,
  emailLogs: ["logs", "email"] as const,
  emailLog: (id: number) => ["logs", "email", id] as const,
  smsLogs: ["logs", "sms"] as const,
  auditLogs: ["logs", "audit"] as const,
  customer: (id: number) => ["customers", id] as const,
  sales: (start?: string, end?: string) => ["sales", start ?? "", end ?? ""] as const,
  osImages: (role: Role) => ["os-images", role] as const,
  /** Outside `servers` on purpose: refreshing the servers must not touch a shown password. */
  credentials: (id: number) => ["server-credentials", id] as const,
};
