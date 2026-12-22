import "server-only";
import { headers } from "next/headers";
import { cache } from "react";
import { isHexColor, resolveAsset } from "@/lib/utils/format";
import type { Area, Branding, SiteContext } from "@/types/api";
import { apiHost, isLocalHost, requestHost, upstreamFetch } from "./upstream";

const FALLBACK_NAME = process.env.NEXT_PUBLIC_APP_NAME || "MetroVPS";

async function getData<T>(apiDomain: string, path: string): Promise<T | null> {
  const res = await upstreamFetch(apiDomain, `/api/${path}`, {
    timeoutMs: 4000,
  });
  if (!res.ok) return null;
  return ((await res.json()) as { data?: T }).data ?? null;
}

// On globalThis so the BFF route can clear what pages read, whichever bundle each was built into.
const store = globalThis as typeof globalThis & { __siteMemo?: Map<string, { value: SiteContext; until: number }> };
const memo = (store.__siteMemo ??= new Map());

/** Forgets every host's branding, so the next page load asks the API again. */
export function forgetSites() {
  memo.clear();
}

async function load(host: string): Promise<SiteContext> {
  const fallback: SiteContext = {
    area: null,
    local: isLocalHost(host),
    name: FALLBACK_NAME,
    logo: null,
    logoDark: null,
    favicon: null,
    color: null,
    supportEmail: null,
  };
  try {
    const domain = apiHost("tenant", host);
    const area = (await getData<{ area: Area }>(domain, "get-site"))?.area ?? null;
    const branding = await getData<Branding>(
      domain,
      area === "portal" ? "get-branding" : "provider/get-platform-branding",
    );
    return {
      ...fallback,
      area,
      // A whitelabel portal must never fall back to the platform's name.
      name: branding?.portal_name || (area === "portal" ? "Customer portal" : FALLBACK_NAME),
      logo: resolveAsset(branding?.logo),
      logoDark: resolveAsset(branding?.logo_dark),
      favicon: resolveAsset(branding?.favicon),
      color: isHexColor(branding?.brand_color) ? branding.brand_color : null,
      supportEmail: branding?.support_email || null,
    };
  } catch {
    return fallback;
  }
}

/** Which app this host serves, and how it is branded. Cached briefly per host. */
export const getSite = cache(async (): Promise<SiteContext> => {
  const host = requestHost(await headers());
  const hit = memo.get(host);
  if (hit && hit.until > Date.now()) return hit.value;
  const value = await load(host);
  if (memo.size > 500) memo.clear();
  memo.set(host, { value, until: Date.now() + (value.area ? 60_000 : 15_000) });
  return value;
});
