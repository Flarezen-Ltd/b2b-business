import { NextResponse, type NextRequest } from "next/server";
import { apiHost, requestHost, upstreamFetch } from "@/lib/server/upstream";

export const dynamic = "force-dynamic";

/** What the API lets people upload; anything else is downloaded, never rendered. */
const INLINE = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "image/x-icon",
  "image/vnd.microsoft.icon",
  "application/pdf",
];

const notFound = () => new NextResponse(null, { status: 404 });

/** Serves the API's uploaded files (logos, KYB documents) on the app's own domain. */
export async function GET(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  // Encoded dots and slashes could climb out of /media/ on the other side.
  if (!pathname.startsWith("/media/") || /%2e|%2f|%5c/i.test(pathname)) return notFound();

  let upstream: Response;
  try {
    upstream = await upstreamFetch(apiHost("tenant", requestHost(req.headers)), `${pathname}${search}`, {
      headers: { Accept: "*/*", "Accept-Encoding": "identity" },
    });
  } catch {
    return new NextResponse(null, { status: 502 });
  }
  if (!upstream.ok) return notFound();

  const type = upstream.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
  const inline = INLINE.includes(type);
  const headers = new Headers({
    "Content-Type": inline ? type : "application/octet-stream",
    "Cache-Control": "private, max-age=60",
  });
  if (!inline) headers.set("Content-Disposition", "attachment");
  // An uploaded SVG opened directly must not run scripts on this origin.
  if (type !== "application/pdf") {
    headers.set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; sandbox");
  }
  return new NextResponse(upstream.body, { headers });
}
