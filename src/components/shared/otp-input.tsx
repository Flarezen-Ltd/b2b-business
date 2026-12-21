"use client";

import { REGEXP_ONLY_DIGITS } from "input-otp";
import { useId } from "react";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

export function OtpInput({
  value,
  onChange,
  error,
  label = "Verification code",
  length = 6,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  error?: string;
  label?: string;
  length?: number;
  autoFocus?: boolean;
}) {
  const id = useId();
  return (
    <Field data-invalid={error ? true : undefined} className="gap-2">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <InputOTP
        id={id}
        maxLength={length}
        pattern={REGEXP_ONLY_DIGITS}
        value={value}
        onChange={onChange}
        autoFocus={autoFocus}
        autoComplete="one-time-code"
        aria-invalid={error ? true : undefined}
        containerClassName="w-full"
      >
        <InputOTPGroup className="w-full">
          {Array.from({ length }, (_, i) => (
            <InputOTPSlot key={i} index={i} aria-invalid={error ? true : undefined} className="h-11 flex-1 text-base" />
          ))}
        </InputOTPGroup>
      </InputOTP>
      {error && <FieldError role="alert">{error}</FieldError>}
    </Field>
  );
}
