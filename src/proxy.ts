import { NextResponse, type NextRequest } from "next/server";
import { cookieName, cookiesSecure } from "@/lib/auth/cookies";
import type { Role } from "@/lib/auth/roles";
import { env } from "@/lib/server/env";
import { siteRoute } from "@/lib/server/site-route";
import { isLoopback, requestHost } from "@/lib/server/upstream";

const PUBLIC = new Set(["/", "/login", "/register", "/forgot-password", "/accept-invite"]);
const ROLE: Record<"reseller" | "portal", Role> = { reseller: "provider", portal: "customer" };

function csp(nonce: string): string {
  const dev = process.env.NODE_ENV === "development";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    // Inline style attributes are required by the brand colours and Sonner.
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: https:${dev ? " http:" : ""}`,
    "font-src 'self' data:",
    `connect-src 'self'${dev ? " ws: wss:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(cookiesSecure() ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

/** The same path on another host, keeping the dev port for *.localhost names. */
function hostUrl(request: NextRequest, target: string, pathname = request.nextUrl.pathname) {
  const local = /\.localhost(:\d+)?$/i.test(target);
  const port = local && !/:\d+$/.test(target) ? (/:(\d+)$/.exec(requestHost(request.headers))?.[1] ?? "") : "";
  return `${local ? "http" : "https"}://${target}${port ? `:${port}` : ""}${pathname}${request.nextUrl.search}`;
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const host = requestHost(request.headers);

  // Plain localhost is no site of its own: developers land on the platform's dashboard host.
  if (isLoopback(host) && !env.TENANT_HOST_OVERRIDE) return NextResponse.redirect(hostUrl(request, env.PLATFORM_HOST));

  // Links from before the area left the URL.
  const legacy = pathname.match(/^\/(?:provider|customer)(\/.*)?$/);
  if (legacy) {
    const url = request.nextUrl.clone();
    url.pathname = legacy[1] ?? "/";
    return NextResponse.redirect(url, 308);
  }

  const site = await siteRoute(host);
  if (!site)
    return new NextResponse("This site is temporarily unavailable. Please try again shortly.", { status: 503 });
  // A portal's free `{slug}` address hands over to its custom domain once that is verified.
  if (site.redirect) return NextResponse.redirect(hostUrl(request, site.redirect), 308);

  const role = site.area ? ROLE[site.area] : null;
  // Optimistic gate only: real authorisation always happens at the API.
  if (role && !PUBLIC.has(pathname) && !request.cookies.has(cookieName(role, "access"))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const policy = csp(nonce);
  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", policy);

  // The host decides the app: `/login` is the reseller console's on the dashboard host, a portal's elsewhere.
  const url = request.nextUrl.clone();
  url.pathname = !role ? "/unknown-site" : pathname === "/" ? "/" : `/${role}${pathname}`;
  const response = NextResponse.rewrite(url, { request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export const config = {
  matcher: ["/((?!bff|media|_next/static|_next/image|brand/|screens/|icon.png|robots.txt).*)"],
};
