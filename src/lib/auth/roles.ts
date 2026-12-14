export type Role = "provider" | "customer";

export const ROLE_HOME: Record<Role, string> = {
  provider: "/provider/dashboard",
  customer: "/customer/dashboard",
};

export const ROLE_LOGIN: Record<Role, string> = {
  provider: "/provider/login",
  customer: "/customer/login",
};

/** API (and BFF) path prefix of each role's account endpoints, relative to `/api/`. */
export const AUTH_BASE: Record<Role, string> = {
  provider: "provider/auth",
  customer: "reseller/auth",
};

/** Only allow same-site relative redirects that stay inside the role's area. */
export function safeNext(role: Role, next: string | null | undefined): string {
  if (!next || !next.startsWith(`/${role}/`) || next.includes("\\") || next.includes("..")) return ROLE_HOME[role];
  if (/^\/[a-z]+\/(login|register|forgot-password)/.test(next)) return ROLE_HOME[role];
  return next;
}
