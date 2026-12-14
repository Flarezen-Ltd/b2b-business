"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, MailCheck } from "lucide-react";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormError, TextField } from "@/components/ui/fields";
import { OtpInput } from "@/components/ui/otp-input";
import { useCooldown } from "@/hooks/use-cooldown";
import { authApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/errors";
import { applyApiErrors } from "@/lib/api/form-errors";
import type { Role } from "@/lib/auth/roles";
import { schemas } from "@/lib/validation";
import { AuthHeading } from "./auth-heading";

interface Props {
  role: Role;
  /** Empty when the user signed in with a phone number. */
  email: string;
  onVerified: () => void;
  onBack: () => void;
}

export function VerifyStep({ role, email, onVerified, onBack }: Props) {
  // The API allows a new code every 60 seconds.
  const cooldown = useCooldown(email ? 60 : 0);
  const [formError, setFormError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    setError,
    trigger,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schemas.verify),
    defaultValues: { email, code: "" },
  });
  const code = useWatch({ control, name: "code" });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await authApi.verifyOtp(role, values);
      onVerified();
    } catch (e) {
      setFormError(applyApiErrors(e, setError, ["email", "code"]));
    }
  });

  const resend = async () => {
    if (!(await trigger("email"))) return;
    setResending(true);
    try {
      await authApi.resendOtp(role, getValues("email"));
      toast.success("If your account needs verification, a new code is on its way.");
      cooldown.start(60);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setResending(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={onBack}
        className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg"
      >
        <ArrowLeft className="size-4" />
        Back
      </button>
      <div className="mb-5 grid size-12 place-items-center rounded-2xl bg-brand-1/10 text-brand-ink">
        <MailCheck className="size-6" />
      </div>
      <AuthHeading
        title="Check your email"
        subtitle={
          email
            ? `Enter the 6-digit code we sent to ${email}. It expires in 10 minutes.`
            : "Enter your account email, then the 6-digit code we send you."
        }
      />
      <form onSubmit={submit} noValidate className="space-y-5">
        <FormError message={formError} />
        {!email && (
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            required
            error={errors.email?.message}
            {...register("email")}
          />
        )}
        <Controller
          control={control}
          name="code"
          render={({ field }) => (
            <OtpInput
              autoFocus={Boolean(email)}
              value={field.value}
              onChange={field.onChange}
              error={errors.code?.message}
            />
          )}
        />
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting} disabled={code.length < 6}>
          Verify and continue
        </Button>
      </form>
      <div className="mt-5 text-center">
        <Button variant="ghost" size="sm" onClick={resend} loading={resending} disabled={cooldown.active}>
          {cooldown.active ? `Resend code in ${cooldown.left}s` : "Send a new code"}
        </Button>
      </div>
    </>
  );
}
