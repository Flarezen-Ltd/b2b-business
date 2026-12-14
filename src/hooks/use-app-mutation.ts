"use client";

import { useMutation, type UseMutationOptions } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api/errors";

interface Opts<TData, TVars> extends UseMutationOptions<TData, Error, TVars> {
  successMessage?: string | ((data: TData, vars: TVars) => string);
  /** Skip the automatic error toast (forms usually render inline errors instead). */
  silent?: boolean;
}

/** useMutation with consistent success / error toasts. Session errors are handled globally. */
export function useAppMutation<TData = unknown, TVars = void>({
  successMessage,
  silent,
  onSuccess,
  onError,
  ...rest
}: Opts<TData, TVars>) {
  return useMutation<TData, Error, TVars>({
    ...rest,
    onSuccess: (data, vars, ctx, meta) => {
      if (successMessage)
        toast.success(typeof successMessage === "function" ? successMessage(data, vars) : successMessage);
      return onSuccess?.(data, vars, ctx, meta);
    },
    onError: (err, vars, ctx, meta) => {
      if (!silent && !(err instanceof ApiError && err.code === "session_expired")) toast.error(errorMessage(err));
      return onError?.(err, vars, ctx, meta);
    },
  });
}
