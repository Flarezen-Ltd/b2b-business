import "server-only";
import type { NextResponse } from "next/server";
import { cookieName, cookiesSecure, type CookieKind } from "@/lib/auth/cookies";
import type { Role } from "@/lib/auth/roles";

/** Reads `exp` from a JWT without verifying it (only used to size the cookie lifetime). */
function secondsLeft(token: string): number {
  try {
    const { exp } = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8"));
    if (typeof exp === "number") return Math.max(0, exp - Math.floor(Date.now() / 1000));
  } catch {}
  return 15 * 60;
}

const set = (res: NextResponse, role: Role, kind: CookieKind, value: string, maxAge: number) =>
  res.cookies.set(cookieName(role, kind), value, {
    httpOnly: true,
    secure: cookiesSecure(),
    sameSite: "lax",
    path: "/",
    maxAge,
  });

/**
 * Both cookies live as long as the refresh token: an expired access token is renewed by the BFF,
 * and until then its cookie still tells the proxy that someone is signed in.
 */
export function setSessionCookies(res: NextResponse, role: Role, access: string, refresh: string) {
  const maxAge = secondsLeft(refresh);
  set(res, role, "access", access, maxAge);
  set(res, role, "refresh", refresh, maxAge);
}

export function clearSessionCookies(res: NextResponse, role: Role) {
  set(res, role, "access", "", 0);
  set(res, role, "refresh", "", 0);
}
