import type { Role } from "./roles";

/**
 * Shared cookie naming. Tokens live ONLY in httpOnly cookies set by the BFF, so browser
 * JavaScript can never read them.
 */
export function cookiesSecure(): boolean {
  return process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false";
}

export type CookieKind = "access" | "refresh";

export function cookieName(role: Role, kind: CookieKind): string {
  const base = `pt_${role === "provider" ? "p" : "c"}_${kind}`;
  // __Host- prefix: Secure, Path=/, no Domain => cannot be overwritten by sibling subdomains.
  return cookiesSecure() ? `__Host-${base}` : base;
}
