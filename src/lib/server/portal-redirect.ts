import "server-only";
import { env } from "./env";
import { apiHost, cleanHost, isLocalHost, upstreamFetch } from "./upstream";

const TTL_MS = 60_000;
const memo = new Map<string, { target: string | null; until: number }>();

/**
 * The custom domain a portal's free `{slug}` address hands over to, once that domain is verified.
 * Null for every other host, and whenever the API can't be asked: a slow API must never stop a page
 * from loading. Answers are kept for a minute per host.
 */
export async function portalRedirect(incoming: string): Promise<string | null> {
  const host = cleanHost(incoming);
  if (!host || isLocalHost(host) || env.TENANT_HOST_OVERRIDE) return null;

  const hit = memo.get(host);
  if (hit && hit.until > Date.now()) return hit.target;

  let target: string | null = null;
  try {
    const res = await upstreamFetch(apiHost("tenant", host), "/api/get-site", { timeoutMs: 2500 });
    if (res.ok) {
      const redirect = ((await res.json()) as { data?: { redirect?: unknown } }).data?.redirect;
      // Only a plain hostname other than this one is followed, so API data can't make an open redirect.
      const clean = typeof redirect === "string" ? cleanHost(redirect) : "";
      target = clean && clean !== host ? clean : null;
    }
  } catch {
    return hit?.target ?? null;
  }
  if (memo.size > 500) memo.clear();
  memo.set(host, { target, until: Date.now() + TTL_MS });
  return target;
}
