import "server-only";
import { z } from "zod";

const optionalHost = z
  .string()
  .trim()
  .toLowerCase()
  .transform((v) => v || undefined)
  .optional();

const schema = z.object({
  API_BASE_URL: z.url().default("https://api.b2b-dash.metrovps.art"),
  PLATFORM_HOST: z.string().trim().toLowerCase().default("dash.metrovps.localhost:3000"),
  TENANT_HOST_OVERRIDE: optionalHost,
  TRUST_PROXY: z.enum(["true", "false"]).default("true"),
  ALLOWED_ORIGINS: z.string().optional(),
  SITE_WEBHOOK_SECRET: z
    .string()
    .trim()
    .min(16)
    .optional()
    .or(z.literal("").transform(() => undefined)),
  UPSTREAM_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(30000),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  // Fail fast with a clear message instead of misbehaving at runtime.
  throw new Error(`Invalid environment configuration: ${z.prettifyError(parsed.error)}`);
}

export const env = {
  ...parsed.data,
  API_BASE_URL: parsed.data.API_BASE_URL.replace(/\/+$/, ""),
  trustProxy: parsed.data.TRUST_PROXY === "true",
  allowedOrigins: (parsed.data.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
};
