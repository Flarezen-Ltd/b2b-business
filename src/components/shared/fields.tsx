"use client";

import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils/cn";

interface Base {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  containerClassName?: string;
}

function Wrapper({
  id,
  label,
  error,
  hint,
  required,
  children,
  className,
}: Base & { id: string; children: ReactNode; className?: string }) {
  return (
    <Field data-invalid={error ? true : undefined} className={cn("gap-2", className)}>
      {label && (
        <FieldLabel htmlFor={id}>
          {label}
          {required && (
            <span className="text-destructive" aria-hidden>
              *
            </span>
          )}
        </FieldLabel>
      )}
      {children}
      {error ? (
        <FieldError id={`${id}-err`} role="alert">
          {error}
        </FieldError>
      ) : hint ? (
        <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>
      ) : null}
    </Field>
  );
}

const aria = (id: string, error?: string, hint?: string) => ({
  "aria-invalid": error ? true : undefined,
  "aria-describedby": error ? `${id}-err` : hint ? `${id}-hint` : undefined,
});

export function TextField({
  label,
  error,
  hint,
  required,
  containerClassName,
  ...props
}: ComponentProps<"input"> & Base) {
  const uid = useId();
  const id = props.id ?? uid;
  return (
    <Wrapper id={id} label={label} error={error} hint={hint} required={required} className={containerClassName}>
      <Input id={id} required={required} {...aria(id, error, hint)} {...props} />
    </Wrapper>
  );
}

export function TextareaField({
  label,
  error,
  hint,
  required,
  containerClassName,
  ...props
}: ComponentProps<"textarea"> & Base) {
  const uid = useId();
  const id = props.id ?? uid;
  return (
    <Wrapper id={id} label={label} error={error} hint={hint} required={required} className={containerClassName}>
      <Textarea id={id} required={required} {...aria(id, error, hint)} {...props} />
    </Wrapper>
  );
}

export function PasswordField({
  label,
  error,
  hint,
  required,
  containerClassName,
  className,
  ...props
}: Omit<ComponentProps<"input">, "type"> & Base) {
  const uid = useId();
  const id = props.id ?? uid;
  const [show, setShow] = useState(false);
  return (
    <Wrapper id={id} label={label} error={error} hint={hint} required={required} className={containerClassName}>
      <div className="relative">
        <Input
          id={id}
          type={show ? "text" : "password"}
          required={required}
          className={cn("pr-10", className)}
          {...aria(id, error, hint)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute top-1/2 right-1 grid size-7 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    </Wrapper>
  );
}

export function SelectField({
  label,
  error,
  hint,
  required,
  containerClassName,
  className,
  children,
  ...props
}: Omit<ComponentProps<"select">, "size"> & Base) {
  const uid = useId();
  const id = props.id ?? uid;
  return (
    <Wrapper id={id} label={label} error={error} hint={hint} required={required} className={containerClassName}>
      <NativeSelect
        id={id}
        required={required}
        className={cn("w-full", className)}
        {...aria(id, error, hint)}
        {...props}
      >
        {children}
      </NativeSelect>
    </Wrapper>
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <Alert variant="destructive" role="alert">
      <AlertCircle />
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}
