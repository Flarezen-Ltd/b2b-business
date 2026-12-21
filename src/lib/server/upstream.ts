import "server-only";
import { DEBUG_API, traceApi } from "./debug";
import { env } from "./env";

/**
 * Which host the API should see:
 * - `provider`: owner endpoints, only accepted for the platform host
 * - `tenant`:   customer / public endpoints, resolved from the portal's domain
 */
export type Audience = "provider" | "tenant";

const HOSTNAME = /^(?=.{1,253}$)[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/;
const LOOPBACK = /^(localhost|127(\.\d+){3})$/;

/** Lower-cases and strips the port; returns "" for anything that is not a plain hostname. */
export function cleanHost(value: string | null | undefined): string {
  const host = (value ?? "").split(",")[0].trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
  return HOSTNAME.test(host) ? host : "";
}

export function requestHost(headers: Headers): string {
  const forwarded = env.trustProxy ? headers.get("x-forwarded-host") : null;
  return (forwarded ?? headers.get("host") ?? "").split(",")[0].trim();
}

/** Plain localhost or 127.x: not a site of its own. */
export function isLoopback(value: string): boolean {
  return LOOPBACK.test(cleanHost(value));
}

/**
 * A developer address that is nobody's portal: plain localhost, or the platform's own *.localhost
 * name. Any other *.localhost name is a portal domain (the CNAME record of `get-brand`).
 */
export function isLocalHost(value: string): boolean {
  const host = cleanHost(value);
  return LOOPBACK.test(host) || (host.endsWith(".localhost") && host === cleanHost(env.PLATFORM_HOST));
}

export function apiHost(audience: Audience, incoming: string): string {
  const host = cleanHost(incoming);
  if (audience === "tenant" && env.TENANT_HOST_OVERRIDE) return env.TENANT_HOST_OVERRIDE;
  // Plain localhost is not a domain the API knows, so act as the platform.
  if (!host || isLocalHost(host)) return env.PLATFORM_HOST;
  return host;
}

/**
 * Calls the API server. It has its own domain, so the domain the browser used travels in
 * X-Forwarded-Host: that is how the API tells the reseller console from a customer portal.
 */
export async function upstreamFetch(
  host: string,
  path: string,
  init: {
    method?: string;
    headers?: Record<string, string>;
    body?: BodyInit;
    timeoutMs?: number;
  } = {},
): Promise<Response> {
  const url = `${env.API_BASE_URL}${path}`;
  const request: RequestInit = {
    method: init.method ?? "GET",
    headers: {
      Accept: "application/json",
      "X-Forwarded-Host": host,
      ...init.headers,
    },
    body: init.body,
    redirect: "manual",
    cache: "no-store",
    signal: AbortSignal.timeout(init.timeoutMs ?? env.UPSTREAM_TIMEOUT_MS),
  };
  const started = Date.now();
  try {
    const response = await fetch(url, request);
    if (DEBUG_API) await traceApi(url, request, response, Date.now() - started);
    return response;
  } catch (error) {
    if (DEBUG_API) console.log(`[api] ${request.method} ${url} failed (X-Forwarded-Host: ${host})`, error);
    throw error;
  }
}
