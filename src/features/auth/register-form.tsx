"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormError, PasswordField, TextField } from "@/components/shared/fields";
import { authApi } from "@/lib/api/endpoints";
import { applyApiErrors } from "@/lib/api/form-errors";
import { ROLE_LOGIN, type Role } from "@/lib/auth/roles";
import { PASSWORD_HINT, schemas } from "@/lib/validation";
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
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schemas.register),
    defaultValues: { full_name: "", email: "", phone: "", password: "" },
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await authApi.register(role, values);
      toast.success("We've sent a verification code by SMS.");
      setSentTo(values.phone);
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
          hint={PASSWORD_HINT}
          required
          error={errors.password?.message}
          {...register("password")}
        />
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          Create account
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href={ROLE_LOGIN[role]} className="font-semibold text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
