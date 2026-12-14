import type { Role } from "@/lib/auth/roles";

/** Central query-key factory: keeps cache invalidation predictable. */
export const qk = {
  me: (role: Role) => ["me", role] as const,
  company: ["company"] as const,
  documentTypes: ["document-types"] as const,
  documents: ["documents"] as const,
  brand: ["brand"] as const,
};
