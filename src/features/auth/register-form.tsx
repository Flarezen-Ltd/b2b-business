"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormError, PasswordField, TextField } from "@/components/shared/fields";
import { PasswordChecklist } from "@/features/account/password-checklist";
import { authApi } from "@/lib/api/endpoints";
import { applyApiErrors } from "@/lib/api/form-errors";
import { ROLE_LOGIN, type Role } from "@/lib/auth/roles";
import { schemas } from "@/lib/validation";
import { AuthHeading } from "./auth-heading";
import { useEnterPortal } from "./use-enter-portal";
import { VerifyStep } from "./verify-step";

const FIELDS = ["full_name", "email", "phone", "password"] as const;

export function RegisterForm({ role }: { role: Role }) {
  const enter = useEnterPortal(role);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schemas.register),
    defaultValues: { full_name: "", email: "", phone: "", password: "", confirm_password: "" },
  });
  const [password, repeat] = useWatch({ control, name: ["password", "confirm_password"] });

  // The repeat only guards against typos here; the API never sees it.
  const submit = handleSubmit(async ({ full_name, email, phone, password }) => {
    setFormError(null);
    try {
      await authApi.register(role, { full_name, email, phone, password });
      toast.success("We've sent a verification code by SMS.");
      setSentTo(phone);
    } catch (e) {
      setFormError(applyApiErrors(e, setError, FIELDS));
    }
  });

  // The form state lives above this branch, so "Back" keeps what was typed.
  if (sentTo)
    return <VerifyStep role={role} phone={sentTo} onVerified={() => enter()} onBack={() => setSentTo(null)} />;

  return (
    <>
      <AuthHeading
        title={role === "provider" ? "Start your cloud brand" : "Create your account"}
        subtitle={
          role === "provider"
            ? "Create your owner account first — you'll add your company next."
            : "It only takes a minute."
        }
      />
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormError message={formError} />
        <TextField
          label="Full name"
          autoComplete="name"
          required
          error={errors.full_name?.message}
          {...register("full_name")}
        />
        <TextField
          label="Phone"
          type="tel"
          autoComplete="tel"
          placeholder="01712345678"
          hint="We send a verification code to this number by SMS."
          required
          error={errors.phone?.message}
          {...register("phone")}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          hint="Used for notices. You can verify it later from your profile."
          required
          error={errors.email?.message}
          {...register("email")}
        />
        <PasswordField
          label="Password"
          autoComplete="new-password"
          required
          error={errors.password?.message}
          {...register("password", { deps: ["confirm_password"] })}
        />
        <PasswordField
          label="Confirm password"
          autoComplete="new-password"
          required
          error={errors.confirm_password?.message}
          {...register("confirm_password")}
        />
        <PasswordChecklist password={password} repeat={repeat} />
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          Create account
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href={ROLE_LOGIN[role]} className="font-semibold text-brand-ink hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
