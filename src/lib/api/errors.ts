export type FieldErrors = Record<string, string>;

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly fieldErrors: FieldErrors;
  /** The `errors` object as the API sent it, for values that are not messages (e.g. a null phone). */
  readonly details: Record<string, unknown>;

  constructor(
    message: string,
    status: number,
    code?: string,
    fieldErrors: FieldErrors = {},
    details: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.details = details;
  }
}

const GENERIC: Record<number, string> = {
  400: "Please check the information you entered.",
  401: "You need to sign in to continue.",
  403: "You don't have permission to do that.",
  404: "We couldn't find what you were looking for.",
  413: "The file you uploaded is too large.",
  429: "Too many attempts. Please wait a moment and try again.",
};

const asText = (v: unknown): string => (Array.isArray(v) ? v.map(asText).join(" ") : typeof v === "string" ? v : "");

/** Parses the API's `{success:false, message, errors}` envelope. */
export function parseApiError(status: number, payload: unknown): ApiError {
  const body = (payload && typeof payload === "object" ? payload : {}) as {
    message?: unknown;
    errors?: unknown;
  };
  const fieldErrors: FieldErrors = {};
  let code: string | undefined;
  let details: Record<string, unknown> = {};

  if (body.errors && typeof body.errors === "object") {
    details = body.errors as Record<string, unknown>;
    for (const [key, value] of Object.entries(body.errors)) {
      if (key === "code" && typeof value === "string") code = value;
      else if (asText(value)) fieldErrors[key] = asText(value);
    }
  }

  let message = asText(body.message);
  // "Invalid input." alone tells the user nothing; surface the first concrete reason.
  const first = fieldErrors.non_field_errors ?? Object.values(fieldErrors)[0];
  if (first && (!message || /^invalid input/i.test(message))) message = first;
  if (!message) message = GENERIC[status] ?? "Something went wrong. Please try again.";

  return new ApiError(message, status, code, fieldErrors, details);
}

export function errorMessage(err: unknown): string {
  if (err instanceof TypeError) return "Network error. Check your connection and try again.";
  if (err instanceof Error && err.message) return err.message;
  return "Something went wrong. Please try again.";
}
