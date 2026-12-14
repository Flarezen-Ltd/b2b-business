"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const control =
  "w-full rounded-xl border border-line bg-surface-2/60 px-3.5 text-sm text-fg placeholder:text-muted/70 transition-all duration-150 hover:border-brand-1/40 focus:border-brand-1 focus:bg-surface focus:outline-none focus:ring-4 focus:ring-brand-1/15 disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger/15";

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
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label htmlFor={id} className="block text-[13px] font-medium text-fg/90">
          {label}
          {required && (
            <span className="ml-0.5 text-danger" aria-hidden>
              *
            </span>
          )}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-err`} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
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
  className,
  ...props
}: ComponentProps<"input"> & Base) {
  const uid = useId();
  const id = props.id ?? uid;
  return (
    <Wrapper id={id} label={label} error={error} hint={hint} required={required} className={containerClassName}>
      <input
        id={id}
        required={required}
        className={cn(control, "h-11", className)}
        {...aria(id, error, hint)}
        {...props}
      />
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
        <input
          id={id}
          type={show ? "text" : "password"}
          className={cn(control, "h-11 pr-11", className)}
          {...aria(id, error, hint)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-surface hover:text-fg"
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    </Wrapper>
  );
}

export function TextareaField({
  label,
  error,
  hint,
  required,
  containerClassName,
  className,
  ...props
}: ComponentProps<"textarea"> & Base) {
  const uid = useId();
  const id = props.id ?? uid;
  return (
    <Wrapper id={id} label={label} error={error} hint={hint} required={required} className={containerClassName}>
      <textarea
        id={id}
        rows={3}
        className={cn(control, "py-2.5 resize-y min-h-20", className)}
        {...aria(id, error, hint)}
        {...props}
      />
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
}: ComponentProps<"select"> & Base) {
  const uid = useId();
  const id = props.id ?? uid;
  return (
    <Wrapper id={id} label={label} error={error} hint={hint} required={required} className={containerClassName}>
      <select
        id={id}
        className={cn(
          control,
          "h-11 appearance-none bg-[length:16px] bg-[right_12px_center] bg-no-repeat pr-9 [background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238ea3bf' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")]",
          className,
        )}
        {...aria(id, error, hint)}
        {...props}
      >
        {children}
      </select>
    </Wrapper>
  );
}

export function CheckboxField({
  label,
  hint,
  className,
  ...props
}: Omit<ComponentProps<"input">, "type"> & { label: string; hint?: string }) {
  const uid = useId();
  const id = props.id ?? uid;
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-surface-2/40 p-3 hover:border-brand-1/40",
        className,
      )}
    >
      <input id={id} type="checkbox" className="mt-0.5 size-4 accent-[var(--brand-2)]" {...props} />
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
    </label>
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <div role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
      {message}
    </div>
  );
}
