import type { FieldPath, FieldValues, UseFormSetError } from "react-hook-form";
import { ApiError, errorMessage } from "./errors";

/**
 * Maps API field errors onto react-hook-form fields. Returns a message for anything that
 * couldn't be attached to a field so the caller can show it in a form-level alert.
 */
export function applyApiErrors<T extends FieldValues>(
  err: unknown,
  setError: UseFormSetError<T>,
  fields: readonly string[],
): string | null {
  if (!(err instanceof ApiError)) return errorMessage(err);
  const entries = Object.entries(err.fieldErrors);
  const attached = entries.filter(([key]) => fields.includes(key));
  for (const [key, message] of attached) setError(key as FieldPath<T>, { type: "server", message });
  return attached.length && attached.length === entries.length ? null : err.message;
}
