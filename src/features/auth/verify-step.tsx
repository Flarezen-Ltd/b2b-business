"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Smartphone } from "lucide-react";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/shared/fields";
import { OtpInput } from "@/components/shared/otp-input";
import { useCooldown } from "@/hooks/use-cooldown";
import { authApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/errors";
import { applyApiErrors } from "@/lib/api/form-errors";
import type { Role } from "@/lib/auth/roles";
import { schemas } from "@/lib/validation";
import { AuthHeading } from "./auth-heading";

interface Props {
  role: Role;
  /** The phone the code was sent to, by SMS. */
  phone: string;
  /** False when no code has just gone out, so "send a new code" is available at once. */
  justSent?: boolean;
  onVerified: () => void;
  onBack: () => void;
}

/** The API allows a new code every 60 seconds. */
const RESEND_SECONDS = 60;

export function VerifyStep({ role, phone, justSent = true, onVerified, onBack }: Props) {
  const cooldown = useCooldown(justSent ? RESEND_SECONDS : 0);
  const [formError, setFormError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schemas.verify),
    defaultValues: { phone, code: "" },
  });
  const code = useWatch({ control, name: "code" });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await authApi.verifyOtp(role, values);
      onVerified();
    } catch (e) {
      setFormError(applyApiErrors(e, setError, ["phone", "code"]));
    }
  });

  const resend = async () => {
    setResending(true);
    try {
      await authApi.resendOtp(role, phone);
      toast.success("A new code is on its way by SMS.");
      cooldown.start(RESEND_SECONDS);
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
        className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back
      </button>
      <div className="mb-5 grid size-9 place-items-center rounded-lg bg-primary/10 text-brand-ink">
        <Smartphone className="size-4" />
      </div>
      <AuthHeading
        title="Check your phone"
        subtitle={`Enter the 6-digit code we sent by SMS to ${phone}. It expires in 10 minutes.`}
      />
      <form onSubmit={submit} noValidate className="space-y-5">
        <FormError message={formError} />
        <Controller
          control={control}
          name="code"
          render={({ field }) => (
            <OtpInput autoFocus value={field.value} onChange={field.onChange} error={errors.code?.message} />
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
