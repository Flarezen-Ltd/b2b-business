import { NextResponse, type NextRequest } from "next/server";
import { cookieName } from "@/lib/auth/cookies";
import { AUTH_BASE, type Role } from "@/lib/auth/roles";
import { DEBUG_API } from "@/lib/server/debug";
import { env } from "@/lib/server/env";
import { csrfOk, fail } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { ROUTES, type RouteRule } from "@/lib/server/routes";
import { clearSessionCookies, setSessionCookies } from "@/lib/server/session";
import { forgetSites } from "@/lib/server/site";
import { forgetSiteRoutes } from "@/lib/server/site-route";
import { requestHost, apiHost, upstreamFetch } from "@/lib/server/upstream";
import type { User } from "@/types/api";

export const dynamic = "force-dynamic";

/** The largest upload (four 5 MB invoice images at once, or two logos and a favicon) plus multipart overhead. */
const MAX_BODY_BYTES = 24 * 1024 * 1024;
const BRAND_CHANGES = /^provider\/(update-branding|set-slug|set-domain|verify-domain)$/;

function clientIp(req: NextRequest): string | undefined {
  if (!env.trustProxy) return undefined;
  // The right-most entry is the one appended by our own reverse proxy.
  return req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || req.headers.get("x-real-ip") || undefined;
}

async function handle(req: NextRequest, ctx: RouteContext<"/bff/[...path]">) {
  const path = (await ctx.params).path.join("/");
  const matches = ROUTES.filter((r) => r.pattern.test(path));
  if (!matches.length) return fail(404, "Not found.");
  const rule = matches.find((r) => r.method === req.method);
  if (!rule) return fail(405, "Method not allowed.");
  if (req.method !== "GET" && !csrfOk(req)) return fail(403, "Cross-site request blocked.", "csrf");

  const ip = clientIp(req);
  // Only endpoints that document query parameters get them (see `query` in the route rules).
  const query = rule.query ? sanitizeQuery(req.nextUrl.searchParams, rule.query) : "";
  // Without a client IP everyone shares one bucket, so it has to be far roomier.
  const limit = rule.sensitive
    ? rateLimit(`auth:${ip ?? "all"}`, ip ? 20 : 300, 60_000)
    : rateLimit(`api:${ip ?? "all"}`, ip ? 600 : 6000, 60_000);
  if (!limit.ok) {
    return fail(429, "Too many requests. Please wait a moment and try again.", "rate_limited", {
      "Retry-After": String(limit.retryAfter),
    });
  }

  const cookie = (kind: "access" | "refresh") =>
    rule.role ? req.cookies.get(cookieName(rule.role, kind))?.value : undefined;
  const access = cookie("access");
  const refresh = cookie("refresh");
  if (rule.role && !access && !refresh) return rule.logout ? signedOut(rule) : expired(rule);

  let body: ArrayBuffer | undefined;
  if (req.method === "POST") {
    if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return fail(413, "The upload is too large.");
    body = await req.arrayBuffer();
    if (body.byteLength > MAX_BODY_BYTES) return fail(413, "The upload is too large.");
  }

  /** Passed on with every call, including the token refresh. */
  const client: Record<string, string> = {};
  if (ip) client["X-Forwarded-For"] = ip;
  const agent = req.headers.get("user-agent");
  if (agent) client["User-Agent"] = agent;

  const headers: Record<string, string> = { ...client };
  const contentType = req.headers.get("content-type");
  if (body?.byteLength && contentType) headers["Content-Type"] = contentType;

  const apiDomain = apiHost(rule.audience, requestHost(req.headers));
  const call = (token: string | undefined) =>
    upstreamFetch(apiDomain, `/api/${path}${query}`, {
      method: req.method,
      headers: token ? { ...headers, Authorization: `Bearer ${token}` } : headers,
      body: body?.byteLength ? body : undefined,
    });

  let upstream: Response | null = null;
  let renewed: string | undefined;
  try {
    if (!rule.role || access) upstream = await call(access);
    // An expired access token is renewed once, and the request repeated (a 401 changed nothing).
    if (rule.role && (!upstream || upstream.status === 401)) {
      const result = refresh ? await renew(rule.role, apiDomain, refresh, client) : null;
      if (!result) return rule.logout ? signedOut(rule) : expired(rule);
      renewed = result;
      upstream = await call(renewed);
    }
    if (!upstream) return expired(rule);
  } catch (err) {
    // The local session is cleared even if the API can't be told about the logout.
    if (rule.logout) return signedOut(rule);
    return err instanceof Error && err.name === "TimeoutError"
      ? fail(504, "The service took too long to respond.", "upstream_timeout")
      : fail(502, "The service is temporarily unavailable.", "upstream_unavailable");
  }

  // A saved brand, slug or domain shows on the customer site at once instead of after the cache minute.
  if (upstream.ok && BRAND_CHANGES.test(path)) {
    forgetSites();
    forgetSiteRoutes();
  }

  const res = await reply(rule, upstream);
  // Skipped when the reply already set or cleared the session itself.
  if (renewed && rule.role && !res.cookies.get(cookieName(rule.role, "access"))) {
    setSessionCookies(res, rule.role, renewed, refresh!);
  }
  if (DEBUG_API) {
    // Local development only: shows in the browser's Network tab what was sent to the API.
    res.headers.set("X-Debug-Api-Url", `${env.API_BASE_URL}/api/${path}`);
    res.headers.set("X-Debug-Forwarded-Host", apiDomain);
    res.headers.set("X-Debug-Api-Status", String(upstream.status));
  }
  return res;
}

/**
 * Trades the refresh token for a new access token. Null means the session is over; any other
 * failure throws, so a temporary API problem never signs the user out.
 */
async function renew(role: Role, apiDomain: string, refresh: string, client: Record<string, string>) {
  const res = await upstreamFetch(apiDomain, `/api/${AUTH_BASE[role]}/refresh-token`, {
    method: "POST",
    headers: { ...client, "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
  });
  if (res.status === 400 || res.status === 401) return null;
  const payload = (await res.json().catch(() => null)) as {
    data?: { access?: string };
  } | null;
  if (!res.ok || !payload?.data?.access) throw new Error(`Token refresh failed with ${res.status}`);
  return payload.data.access;
}

/** Keeps only the documented parameters, so nothing else can be smuggled to the API. */
function sanitizeQuery(params: URLSearchParams, allowed: readonly string[]) {
  const out = new URLSearchParams();
  for (const name of allowed) {
    const value = params.get(name);
    if (value && value.length <= 40) out.set(name, value);
  }
  const text = out.toString();
  return text ? `?${text}` : "";
}

/** Turns the API's answer into what the browser is allowed to see. */
async function reply(rule: RouteRule, upstream: Response): Promise<NextResponse> {
  if (rule.logout) return signedOut(rule);
  if (rule.role && upstream.status === 401) return expired(rule);
  // Upstream redirects are never followed or exposed.
  if (upstream.status >= 300 && upstream.status < 400) return fail(502, "The service is temporarily unavailable.");
  if (rule.issues && upstream.ok) return issueSession(rule.issues, upstream);

  const out = new Headers({ "Cache-Control": "no-store" });
  for (const name of ["content-type", "content-disposition", "retry-after"]) {
    const value = upstream.headers.get(name);
    if (value) out.set(name, value);
  }
  return new NextResponse(upstream.status === 204 ? null : upstream.body, {
    status: upstream.status,
    headers: out,
  });
}

/** Moves the JWTs into httpOnly cookies so browser JavaScript never sees them. */
async function issueSession(role: NonNullable<RouteRule["issues"]>, upstream: Response) {
  const payload = (await upstream.json().catch(() => null)) as {
    message?: string;
    data?: { access?: string; refresh?: string; user?: User };
  } | null;
  const { access, refresh, user } = payload?.data ?? {};
  if (!access || !refresh) return fail(502, "Sign-in failed. Please try again.");

  const res = NextResponse.json(
    { success: true, message: payload?.message ?? "", data: { user } },
    { status: upstream.status, headers: { "Cache-Control": "no-store" } },
  );
  setSessionCookies(res, role, access, refresh);
  return res;
}

function signedOut(rule: RouteRule) {
  const res = NextResponse.json({
    success: true,
    message: "Signed out.",
    data: null,
  });
  clearSessionCookies(res, rule.role!);
  return res;
}

function expired(rule: RouteRule) {
  const res = fail(401, "Your session has expired. Please sign in again.", "session_expired");
  clearSessionCookies(res, rule.role!);
  return res;
}

export { handle as GET, handle as POST, handle as DELETE };
