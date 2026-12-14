import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "./env";
import { requestHost } from "./upstream";

/** Errors use the same envelope as the API. */
export function fail(status: number, message: string, code?: string, headers?: Record<string, string>) {
  return NextResponse.json(
    { success: false, message, errors: code ? { code } : null },
    { status, headers: { "Cache-Control": "no-store", ...headers } },
  );
}

/** CSRF defence in depth: custom header (forces a CORS preflight) plus a same-origin check. */
export function csrfOk(req: NextRequest): boolean {
  if (req.headers.get("x-requested-with") !== "portal") return false;
  const origin = req.headers.get("origin");
  if (!origin) {
    const site = req.headers.get("sec-fetch-site");
    return !site || site === "same-origin" || site === "none";
  }
  try {
    const url = new URL(origin);
    return url.host === requestHost(req.headers) || env.allowedOrigins.includes(url.origin);
  } catch {
    return false;
  }
}
