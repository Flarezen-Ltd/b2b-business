import "server-only";
import type { Area } from "@/types/api";
import { env } from "./env";
import { apiHost, cleanHost, upstreamFetch } from "./upstream";

export interface SiteRoute {
  /** Null when the API doesn't know this host. */
  area: Area | null;
  /** The custom domain a portal's `{slug}` address hands over to, once that domain is verified. */
  redirect: string | null;
}

const TTL_MS = 60_000;
const store = globalThis as typeof globalThis & { __siteRouteMemo?: Map<string, { value: SiteRoute; until: number }> };
const memo = (store.__siteRouteMemo ??= new Map());

/** Forgets every host's answer, so the next request asks the API again. */
export function forgetSiteRoutes() {
  memo.clear();
}

/** What the API says this host is. Null only when the API can't be asked; answers are kept a minute. */
export async function siteRoute(incoming: string): Promise<SiteRoute | null> {
  const host = cleanHost(incoming);
  const hit = memo.get(host);
  if (hit && hit.until > Date.now()) return hit.value;

  let value: SiteRoute;
  try {
    const res = await upstreamFetch(apiHost("tenant", host), "/api/get-site", { timeoutMs: 2500 });
    if (!res.ok) return hit?.value ?? null;
    const data = ((await res.json()) as { data?: { area?: unknown; redirect?: unknown } }).data;
    const area = data?.area === "reseller" || data?.area === "portal" ? data.area : null;
    // Only a plain hostname other than this one is followed, so API data can't make an open redirect.
    const clean = typeof data?.redirect === "string" ? cleanHost(data.redirect) : "";
    value = { area, redirect: clean && clean !== host && !env.TENANT_HOST_OVERRIDE ? clean : null };
  } catch {
    return hit?.value ?? null;
  }
  if (memo.size > 500) memo.clear();
  memo.set(host, { value, until: Date.now() + TTL_MS });
  return value;
}
