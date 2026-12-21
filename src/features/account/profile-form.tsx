"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { FormError, TextField, TextareaField } from "@/components/shared/fields";
import { FileField } from "@/components/shared/file-field";
import { useAppMutation } from "@/hooks/use-app-mutation";
import { useObjectUrl } from "@/hooks/use-object-url";
import { authApi } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { applyApiErrors } from "@/lib/api/form-errors";
import { qk } from "@/lib/api/keys";
import type { Role } from "@/lib/auth/roles";
import { FILE_RULES, schemas } from "@/lib/validation";
import type { User } from "@/types/api";

const FIELDS = ["full_name", "phone", "billing_address"] as const;

export function ProfileForm({ role, user }: { role: Role; user: User }) {
  const qc = useQueryClient();
  const [picture, setPicture] = useState<File | null>(null);
  const [removePicture, setRemovePicture] = useState(false);
  const [pictureError, setPictureError] = useState<string>();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, dirtyFields, isDirty },
  } = useForm({
    resolver: zodResolver(schemas.profile),
    values: { full_name: user.full_name, phone: user.phone ?? "", billing_address: user.billing_address ?? "" },
    resetOptions: { keepDirtyValues: true },
  });
  const preview = useObjectUrl(picture);

  const save = useAppMutation({
    mutationFn: (form: FormData) => authApi.updateProfile(role, form),
    successMessage: "Profile saved.",
    silent: true,
  });

  const submit = handleSubmit((values) => {
    setFormError(null);
    setPictureError(undefined);
    // Partial update: only send what actually changed. An empty value removes it.
    const form = new FormData();
    for (const key of FIELDS) if (dirtyFields[key]) form.set(key, values[key]);
    if (picture) form.set("avatar", picture);
    else if (removePicture) form.set("avatar", "");
    save.mutate(form, {
      onSuccess: (updated) => {
        setPicture(null);
        setRemovePicture(false);
        reset(
          {
            full_name: updated.full_name,
            phone: updated.phone ?? "",
            billing_address: updated.billing_address ?? "",
          },
          { keepDirtyValues: false },
        );
        qc.setQueryData(qk.me(role), updated);
        if (!updated.phone_verified_at)
          toast.info("Verify your new phone number below, or you can't sign in next time.");
      },
      onError: (e) => {
        setPictureError(e instanceof ApiError ? e.fieldErrors.avatar : undefined);
        setFormError(applyApiErrors(e, setError, [...FIELDS, "avatar"]));
      },
    });
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>Your name, phone number and picture.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} noValidate className="space-y-4">
          <FormError message={formError} />
          <div className="flex flex-wrap items-center gap-4">
            <UserAvatar
              src={preview ?? (removePicture ? null : user.avatar)}
              name={user.full_name}
              className="size-16 text-lg"
            />
            <div className="min-w-0">
              <p className="break-all text-sm font-medium">{user.email}</p>
              <p className="text-xs text-muted-foreground">Your email address can&apos;t be changed.</p>
              {user.avatar && !picture && (
                <Button variant="ghost" size="sm" className="-ml-3 mt-1" onClick={() => setRemovePicture((v) => !v)}>
                  {removePicture ? "Keep current picture" : "Remove picture"}
                </Button>
              )}
            </div>
          </div>
          <FileField
            label="New picture"
            hint="A square photo works best"
            rule={FILE_RULES.avatar}
            file={picture}
            error={pictureError}
            onChange={(file) => {
              setPicture(file);
              setPictureError(undefined);
              if (file) setRemovePicture(false);
            }}
          />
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
            hint="Required. If you change it, you verify the new number before your next sign-in."
            required
            error={errors.phone?.message}
            {...register("phone")}
          />
          {role === "customer" && (
            <TextareaField
              label="Billing address"
              autoComplete="street-address"
              rows={3}
              maxLength={500}
              hint="Optional. Printed on your invoices from now on."
              error={errors.billing_address?.message}
              {...register("billing_address")}
            />
          )}
          <Button type="submit" loading={save.isPending} disabled={!isDirty && !picture && !removePicture}>
            Save changes
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
