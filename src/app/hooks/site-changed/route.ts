import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/server/env";
import { forgetSites } from "@/lib/server/site";
import { forgetSiteRoutes } from "@/lib/server/site-route";

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** The API calls this after a portal's brand, slug or domain changes, so sites don't wait out the cache. */
export async function POST(req: NextRequest) {
  const secret = env.SITE_WEBHOOK_SECRET;
  if (!secret) return new NextResponse(null, { status: 404 });
  const sent = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!same(sent, secret)) return new NextResponse(null, { status: 401 });
  forgetSites();
  forgetSiteRoutes();
  return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
