export type Role = "provider" | "customer";

export const ROLE_HOME: Record<Role, string> = {
  provider: "/dashboard",
  customer: "/dashboard",
};

export const ROLE_LOGIN: Record<Role, string> = {
  provider: "/login",
  customer: "/login",
};

/** API (and BFF) path prefix of each role's account endpoints, relative to `/api/`. */
export const AUTH_BASE: Record<Role, string> = {
  provider: "provider/auth",
  customer: "reseller/auth",
};

/** Only allow same-site relative redirects, never back to a sign-in page. */
export function safeNext(role: Role, next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\") || next.includes(".."))
    return ROLE_HOME[role];
  if (/^\/(login|register|forgot-password)\b/.test(next)) return ROLE_HOME[role];
  return next;
}
