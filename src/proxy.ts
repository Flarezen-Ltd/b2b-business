import { NextResponse, type NextRequest } from "next/server";
import { cookieName, cookiesSecure } from "@/lib/auth/cookies";
import type { Role } from "@/lib/auth/roles";
import { portalRedirect } from "@/lib/server/portal-redirect";
import { requestHost } from "@/lib/server/upstream";

const PROTECTED = /^\/(provider|customer)\/(?!login$|register$|forgot-password$).+/;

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

/** The same page on the portal's own domain. */
function customDomainUrl(request: NextRequest, target: string) {
  const { pathname, search } = request.nextUrl;
  const local = /\.localhost$/i.test(target);
  const port = local ? (/:(\d+)$/.exec(requestHost(request.headers))?.[1] ?? "") : "";
  return `${local ? "http" : "https"}://${target}${port ? `:${port}` : ""}${pathname}${search}`;
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // A portal's free `{slug}` address hands over to its custom domain once that is verified.
  const target = await portalRedirect(requestHost(request.headers));
  if (target) return NextResponse.redirect(customDomainUrl(request, target), 308);

  // Optimistic gate only: real authorisation always happens at the API.
  const match = pathname.match(PROTECTED);
  if (match && !request.cookies.has(cookieName(match[1] as Role, "access"))) {
    const url = request.nextUrl.clone();
    url.pathname = `/${match[1]}/login`;
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const policy = csp(nonce);
  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", policy);

  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export const config = {
  matcher: [
    {
      // `bff` is excluded so uploads aren't buffered (and truncated) by the proxy.
      source: "/((?!bff|media|_next/static|_next/image|brand|screens|icon.png|robots.txt).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
