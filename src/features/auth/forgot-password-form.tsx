"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormError, PasswordField, TextField } from "@/components/shared/fields";
import { OtpInput } from "@/components/shared/otp-input";
import { useCooldown } from "@/hooks/use-cooldown";
import { authApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/errors";
import { applyApiErrors } from "@/lib/api/form-errors";
import { ROLE_LOGIN, type Role } from "@/lib/auth/roles";
import { PASSWORD_HINT, schemas } from "@/lib/validation";
import { AuthHeading } from "./auth-heading";

// The API never says whether the account exists, so neither does this.
const SENT = "If we found that account, a reset code is on its way.";

/** A phone loses its spaces and dashes; an email is only trimmed. */
const tidy = (value: string) => (value.includes("@") ? value.trim() : value.replace(/[\s\-()]/g, ""));

const isEmail = (value: string) => value.includes("@");

export function ForgotPasswordForm({ role }: { role: Role }) {
  const [identifier, setIdentifier] = useState("");
  const [sent, setSent] = useState(false);
  // One code per 60 seconds per account.
  const cooldown = useCooldown();

  const send = async (to: string) => {
    await authApi.forgotPassword(role, to);
    toast.success(SENT);
    cooldown.start(60);
    setIdentifier(to);
    setSent(true);
  };

  return (
    <>
      {sent ? (
        <button
          type="button"
          onClick={() => setSent(false)}
          className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Use another phone or email
        </button>
      ) : (
        <Link
          href={ROLE_LOGIN[role]}
          className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to sign in
        </Link>
      )}
      {sent ? (
        <ResetStep role={role} identifier={identifier} cooldown={cooldown.left} onResend={() => send(identifier)} />
      ) : (
        <IdentifierStep defaultValue={identifier} onSend={send} />
      )}
    </>
  );
}

function IdentifierStep({
  defaultValue,
  onSend,
}: {
  defaultValue: string;
  onSend: (identifier: string) => Promise<void>;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schemas.forgotPassword),
    defaultValues: { identifier: defaultValue },
  });

  const submit = handleSubmit(async ({ identifier }) => {
    setFormError(null);
    try {
      await onSend(tidy(identifier));
    } catch (e) {
      setFormError(applyApiErrors(e, setError, ["identifier"]));
    }
  });

  return (
    <>
      <AuthHeading
        title="Forgot your password?"
        subtitle="Enter your phone number and we'll text you a 6-digit code. If your email is verified, you can use it instead."
      />
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormError message={formError} />
        <TextField
          label="Phone or verified email"
          autoComplete="username"
          placeholder="01712345678"
          required
          error={errors.identifier?.message}
          {...register("identifier")}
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
  identifier: string;
  /** Seconds until another code may be requested. */
  cooldown: number;
  onResend: () => Promise<void>;
}

function ResetStep({ role, identifier, cooldown, onResend }: ResetProps) {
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
      await authApi.resetPassword(role, { identifier, code, new_password });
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
      <AuthHeading
        title="Set a new password"
        subtitle={`Enter the code we sent ${isEmail(identifier) ? "by email" : "by SMS"} to ${identifier}. It expires in 10 minutes.`}
      />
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
