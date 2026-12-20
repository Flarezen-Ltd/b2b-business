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
  /** Under `wallet`: the discount follows from approved deposits. */
  discount: ["wallet", "provider", "discount"] as const,
  catalog: ["packages", "provider"] as const,
  offered: ["packages", "customer"] as const,
  servers: ["servers"] as const,
  server: (id: number) => ["servers", id] as const,
  vmStatus: (id: number) => ["servers", id, "status"] as const,
  customerServers: ["customer-servers"] as const,
  sales: (start?: string, end?: string) => ["sales", start ?? "", end ?? ""] as const,
  osImages: ["os-images"] as const,
  /** Outside `servers` on purpose: refreshing the servers must not touch a shown password. */
  credentials: (id: number) => ["server-credentials", id] as const,
};
