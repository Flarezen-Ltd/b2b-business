import type { Role } from "@/lib/auth/roles";
import { ApiError, parseApiError } from "./errors";

export const SESSION_EXPIRED_EVENT = "portal:session-expired";

/** Calls the BFF and unwraps the `{success, message, data}` envelope. */
export async function request<T>(path: string, init: { method?: "GET" | "POST" | "DELETE"; body?: unknown } = {}) {
  const { method = "GET", body } = init;
  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-Requested-With": "portal",
  };
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers["Content-Type"] = "application/json";

  const res = await fetch(`/bff/${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    credentials: "same-origin",
    cache: "no-store",
  });

  const payload = res.status === 204 ? null : await res.json().catch(() => null);

  if (!res.ok) {
    const error = parseApiError(res.status, payload);
    if (error.code === "session_expired" && typeof window !== "undefined") {
      const role: Role = path.startsWith("provider/") ? "provider" : "customer";
      window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT, { detail: { role } }));
    }
    throw error;
  }
  if (res.status !== 204 && payload === null) throw new ApiError("Unexpected response from the server.", res.status);
  return ((payload as { data?: T } | null)?.data ?? null) as T;
}
