"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { PasswordChecklist } from "./password-checklist";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { FormError, PasswordField } from "@/components/shared/fields";
import { authApi } from "@/lib/api/endpoints";
import { applyApiErrors } from "@/lib/api/form-errors";
import type { Role } from "@/lib/auth/roles";
import { schemas } from "@/lib/validation";

const EMPTY = { current_password: "", new_password: "", confirm_password: "" };

export function PasswordForm({
  role,
  title = "Password",
  description = "Changing it signs you out everywhere else.",
  onChanged,
}: {
  role: Role;
  title?: string;
  description?: string;
  onChanged?: () => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schemas.changePassword),
    defaultValues: EMPTY,
  });

  const [next, repeat] = useWatch({ control, name: ["new_password", "confirm_password"] });

  const submit = handleSubmit(async ({ current_password, new_password }) => {
    setFormError(null);
    try {
      await authApi.changePassword(role, { current_password, new_password });
      reset(EMPTY);
      toast.success("Password changed. Your other devices have been signed out.");
      onChanged?.();
    } catch (e) {
      setFormError(applyApiErrors(e, setError, ["current_password", "new_password"]));
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} noValidate className="space-y-4">
          <FormError message={formError} />
          <PasswordField
            label="Current password"
            autoComplete="current-password"
            required
            error={errors.current_password?.message}
            {...register("current_password")}
          />
          <PasswordField
            label="New password"
            autoComplete="new-password"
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
          <PasswordChecklist password={next} repeat={repeat} />
          <Button type="submit" loading={isSubmitting}>
            Change password
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
