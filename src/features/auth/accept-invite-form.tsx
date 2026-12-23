"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LinkIcon } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ButtonLink } from "@/components/shared/button-link";
import { FormError, PasswordField } from "@/components/shared/fields";
import { EmptyState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { authApi } from "@/lib/api/endpoints";
import { applyApiErrors } from "@/lib/api/form-errors";
import { ROLE_LOGIN } from "@/lib/auth/roles";
import { PASSWORD_HINT, schemas } from "@/lib/validation";
import { AuthHeading } from "./auth-heading";

/** The link a reseller's invitation carries: `/accept-invite?uid=…&token=…`. */
export function AcceptInviteForm() {
  const params = useSearchParams();
  const uid = params.get("uid") ?? "";
  const token = params.get("token") ?? "";
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schemas.acceptInvite),
    defaultValues: { new_password: "", confirm_password: "" },
  });

  if (!uid || !token) {
    return (
      <EmptyState
        icon={LinkIcon}
        title="This link is incomplete"
        description="Open the invitation link from your email or SMS again, or ask for a new one."
        action={<ButtonLink href={ROLE_LOGIN.customer}>Go to sign in</ButtonLink>}
      />
    );
  }

  const submit = handleSubmit(async ({ new_password }) => {
    setFormError(null);
    try {
      await authApi.acceptInvite({ uid, token, new_password });
      toast.success("Password set. Sign in to continue.");
      router.replace(ROLE_LOGIN.customer);
    } catch (e) {
      setFormError(applyApiErrors(e, setError, ["new_password"]));
    }
  });

  return (
    <>
      <AuthHeading
        title="Choose your password"
        subtitle="You were invited to this portal. Set a password to finish creating your account."
      />
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormError message={formError} />
        <PasswordField
          label="Password"
          autoComplete="new-password"
          hint={PASSWORD_HINT}
          required
          error={errors.new_password?.message}
          {...register("new_password")}
        />
        <PasswordField
          label="Repeat password"
          autoComplete="new-password"
          required
          error={errors.confirm_password?.message}
          {...register("confirm_password")}
        />
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          Set password
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-muted-foreground">
        The link works once and expires after 3 days.{" "}
        <Link href={ROLE_LOGIN.customer} className="font-medium text-brand-ink hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
