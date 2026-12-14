"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormError, PasswordField, TextField } from "@/components/ui/fields";
import { authApi } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { applyApiErrors } from "@/lib/api/form-errors";
import { safeNext, type Role } from "@/lib/auth/roles";
import { schemas } from "@/lib/validation";
import { AuthHeading } from "./auth-heading";
import { useEnterPortal } from "./use-enter-portal";
import { VerifyStep } from "./verify-step";

export function LoginForm({ role }: { role: Role }) {
  const next = safeNext(role, useSearchParams().get("next"));
  const enter = useEnterPortal(role);
  /** Set when the account still has to verify its email. */
  const [unverified, setUnverified] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schemas.login),
    defaultValues: { identifier: "", password: "" },
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await authApi.login(role, values);
      enter(next);
    } catch (e) {
      if (e instanceof ApiError && e.code === "email_not_verified") {
        const email = values.identifier.includes("@") ? values.identifier : "";
        // Best effort: the verify screen offers "send a new code" if this fails.
        if (email) await authApi.resendOtp(role, email).catch(() => {});
        setUnverified(email);
        return;
      }
      setFormError(applyApiErrors(e, setError, ["identifier", "password"]));
    }
  });

  if (unverified !== null) {
    return (
      <VerifyStep role={role} email={unverified} onVerified={() => enter(next)} onBack={() => setUnverified(null)} />
    );
  }

  return (
    <>
      <AuthHeading
        title="Welcome back"
        subtitle={role === "provider" ? "Sign in to manage your company and portal." : "Sign in to your account."}
      />
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormError message={formError} />
        <TextField
          label="Email or phone"
          autoComplete="username"
          placeholder="you@company.com"
          required
          error={errors.identifier?.message}
          {...register("identifier")}
        />
        <PasswordField
          label="Password"
          autoComplete="current-password"
          required
          error={errors.password?.message}
          {...register("password")}
        />
        <div className="-mt-1 text-right">
          <Link href={`/${role}/forgot-password`} className="text-sm font-medium text-brand-ink hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          Sign in
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        No account yet?{" "}
        <Link href={`/${role}/register`} className="font-semibold text-brand-ink hover:underline">
          Create one
        </Link>
      </p>
    </>
  );
}
