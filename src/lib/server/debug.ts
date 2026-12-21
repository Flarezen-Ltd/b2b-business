import "server-only";

/** API tracing for `npm run dev` only; a production build never logs or exposes any of it. */
export const DEBUG_API = process.env.NODE_ENV === "development";

const SECRET = /^(authorization|cookie|set-cookie|(\w+_)?password|code|access|refresh)$/i;
const MAX_CHARS = 4000;

const redact = (key: string, value: unknown) => (SECRET.test(key) && typeof value === "string" ? "***" : value);

/** Pretty JSON with passwords, codes and tokens masked. Other content is only described. */
function preview(body: BodyInit | undefined, contentType: string): string | null {
  if (body === undefined) return null;
  if (!contentType.includes("json")) return `<${contentType || "unknown"} body>`;
  const text = typeof body === "string" ? body : Buffer.from(body as ArrayBuffer).toString("utf8");
  try {
    return JSON.stringify(JSON.parse(text), redact, 2).slice(0, MAX_CHARS);
  } catch {
    return "<unreadable JSON>";
  }
}

const list = (headers: [string, string][]) => headers.map(([k, v]) => `    ${k}: ${redact(k, v)}`).join("\n");

export async function traceApi(url: string, init: RequestInit, response: Response, ms: number) {
  const sent = new Headers(init.headers);
  const type = response.headers.get("content-type") ?? "";
  // Only clone JSON: reading a file download here would buffer it.
  const received = type.includes("json") ? await response.clone().text() : undefined;
  const sentBody = preview(init.body ?? undefined, sent.get("content-type") ?? "");

  console.log(
    [
      `\n[api] ${init.method} ${url} -> ${response.status} (${ms} ms)`,
      "  request headers:",
      list([...sent]),
      sentBody && `  request body: ${sentBody}`,
      "  response headers:",
      list([...response.headers]),
      `  response body: ${received === undefined ? `<${type || "no"} body>` : preview(received, type)}`,
    ]
      .filter(Boolean)
      .join("\n"),
  );
}
