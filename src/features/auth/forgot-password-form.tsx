"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormError, PasswordField, TextField } from "@/components/ui/fields";
import { OtpInput } from "@/components/ui/otp-input";
import { useCooldown } from "@/hooks/use-cooldown";
import { authApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/errors";
import { applyApiErrors } from "@/lib/api/form-errors";
import { ROLE_LOGIN, type Role } from "@/lib/auth/roles";
import { PASSWORD_HINT, schemas } from "@/lib/validation";
import { AuthHeading } from "./auth-heading";

// The API never says whether the account exists, so neither does this.
const SENT = "If an account exists for that email, a reset code is on its way.";

export function ForgotPasswordForm({ role }: { role: Role }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  // One email per 60 seconds per account.
  const cooldown = useCooldown();

  const send = async (to: string) => {
    await authApi.forgotPassword(role, to);
    toast.success(SENT);
    cooldown.start(60);
    setEmail(to);
    setSent(true);
  };

  return (
    <>
      {sent ? (
        <button
          type="button"
          onClick={() => setSent(false)}
          className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg"
        >
          <ArrowLeft className="size-4" />
          Use another email
        </button>
      ) : (
        <Link
          href={ROLE_LOGIN[role]}
          className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg"
        >
          <ArrowLeft className="size-4" />
          Back to sign in
        </Link>
      )}
      {sent ? (
        <ResetStep role={role} email={email} cooldown={cooldown.left} onResend={() => send(email)} />
      ) : (
        <EmailStep defaultEmail={email} onSend={send} />
      )}
    </>
  );
}

function EmailStep({ defaultEmail, onSend }: { defaultEmail: string; onSend: (email: string) => Promise<void> }) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schemas.forgotPassword),
    defaultValues: { email: defaultEmail },
  });

  const submit = handleSubmit(async ({ email }) => {
    setFormError(null);
    try {
      await onSend(email);
    } catch (e) {
      setFormError(applyApiErrors(e, setError, ["email"]));
    }
  });

  return (
    <>
      <AuthHeading title="Forgot your password?" subtitle="We'll email you a 6-digit code to set a new one." />
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormError message={formError} />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          required
          error={errors.email?.message}
          {...register("email")}
        />
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          Send code
        </Button>
      </form>
    </>
  );
}

interface ResetProps {
  role: Role;
  email: string;
  /** Seconds until another code may be requested. */
  cooldown: number;
  onResend: () => Promise<void>;
}

function ResetStep({ role, email, cooldown, onResend }: ResetProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schemas.resetPassword),
    defaultValues: { code: "", new_password: "", confirm_password: "" },
  });

  const submit = handleSubmit(async ({ code, new_password }) => {
    setFormError(null);
    try {
      await authApi.resetPassword(role, { email, code, new_password });
      toast.success("Password updated. Sign in with your new password.");
      router.replace(ROLE_LOGIN[role]);
    } catch (e) {
      setFormError(applyApiErrors(e, setError, ["code", "new_password"]));
    }
  });

  const resend = async () => {
    setResending(true);
    try {
      await onResend();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setResending(false);
    }
  };

  return (
    <>
      <AuthHeading title="Set a new password" subtitle={`Enter the code sent to ${email}. It expires in 10 minutes.`} />
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormError message={formError} />
        <Controller
          control={control}
          name="code"
          render={({ field }) => (
            <OtpInput autoFocus value={field.value} onChange={field.onChange} error={errors.code?.message} />
          )}
        />
        <PasswordField
          label="New password"
          autoComplete="new-password"
          hint={PASSWORD_HINT}
          required
          error={errors.new_password?.message}
          {...register("new_password")}
        />
        <PasswordField
          label="Repeat new password"
          autoComplete="new-password"
          required
          error={errors.confirm_password?.message}
          {...register("confirm_password")}
        />
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          Update password
        </Button>
      </form>
      <div className="mt-5 text-center">
        <Button variant="ghost" size="sm" onClick={resend} loading={resending} disabled={cooldown > 0}>
          {cooldown > 0 ? `Resend code in ${cooldown}s` : "Send a new code"}
        </Button>
      </div>
    </>
  );
}
