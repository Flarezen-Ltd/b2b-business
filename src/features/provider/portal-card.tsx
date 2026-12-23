"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Globe2, Link2 } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { ToneBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/shared/button-link";
import { Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent } from "@/components/ui/card";
import { CopyButton } from "@/components/shared/copy-button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormError, TextField } from "@/components/shared/fields";
import { useAppMutation } from "@/hooks/use-app-mutation";
import { brandApi } from "@/lib/api/endpoints";
import { applyApiErrors } from "@/lib/api/form-errors";
import { qk } from "@/lib/api/keys";
import { portalUrl } from "@/lib/utils/portal";
import { schemas } from "@/lib/validation";
import type { Domain } from "@/types/api";

/**
 * The portal's free address, `{slug}.portals.…`. It is live as soon as the company is active, with no
 * DNS to set up. Once a custom domain is verified, this address hands visitors over to it.
 */
export function PortalCard({
  slug,
  slugHost,
  domain,
}: {
  slug: string | null;
  slugHost: string | null;
  domain: Domain | null;
}) {
  const qc = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    control,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(schemas.slug),
    values: { slug: slug ?? "" },
    resetOptions: { keepDirtyValues: true },
  });
  const typed = useWatch({ control, name: "slug" });

  // Everything after the slug in the live address (".portals.…"), so it isn't hard-coded here.
  const suffix = slug && slugHost?.startsWith(`${slug}.`) ? slugHost.slice(slug.length) : null;
  const redirects = domain?.status === "verified";

  const save = useAppMutation({
    mutationFn: brandApi.setSlug,
    silent: true,
    successMessage: "Portal address changed.",
    onSuccess: (_, value) => {
      reset({ slug: value }, { keepDirtyValues: false });
      return qc.invalidateQueries({ queryKey: qk.brand });
    },
    onError: (e) => setFormError(applyApiErrors(e, setError, ["slug"])),
    onSettled: () => setPending(null),
  });

  const submit = handleSubmit(({ slug: value }) => {
    setFormError(null);
    // The old address stops working at once, so changing an existing one is confirmed first.
    if (slug && value !== slug) setPending(value);
    else save.mutate(value);
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your portal</CardTitle>
        <CardDescription>Live as soon as your company is approved. No DNS needed.</CardDescription>
        <CardAction>
          {
            <ToneBadge tone={slugHost ? "success" : "warning"} dot>
              {slugHost ? (redirects ? "Redirects to your domain" : "Live") : "Choose an address"}
            </ToneBadge>
          }
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-5">
        {slugHost ? (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-muted/40 p-3.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/12 text-brand-ink">
              <Globe2 className="size-4" />
            </span>
            <div className="min-w-48 flex-1">
              <p className="text-xs text-muted-foreground">Portal address</p>
              <p className="break-all font-mono text-sm font-medium">{slugHost}</p>
            </div>
            <CopyButton value={slugHost} label="portal address" />
            <ButtonLink href={portalUrl(slugHost)} target="_blank" rel="noopener noreferrer" prefetch={false}>
              Open portal <ArrowRight className="size-4" />
            </ButtonLink>
          </div>
        ) : null}

        {redirects && domain && (
          <p role="status" className="flex items-start gap-2 text-sm text-muted-foreground">
            <Link2 className="mt-0.5 size-4 shrink-0 text-brand-ink" aria-hidden />
            <span>
              Your domain <strong className="font-semibold text-foreground">{domain.hostname}</strong> is verified, so
              visitors to this address are sent there.
            </span>
          </p>
        )}

        <form onSubmit={submit} noValidate className="space-y-3">
          <FormError message={formError} />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <TextField
              label="Address name"
              placeholder="my-company"
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              maxLength={40}
              containerClassName="flex-1"
              hint={
                suffix || slugHost
                  ? `Your address: ${(typed || "name").toLowerCase()}${suffix ?? ""}`
                  : "3–40 lowercase letters, numbers or hyphens."
              }
              error={errors.slug?.message}
              {...register("slug")}
            />
            <Button
              type="submit"
              size="lg"
              className="h-11 sm:mt-[23px]"
              loading={save.isPending}
              disabled={!isDirty && Boolean(slug)}
            >
              {slug ? "Change address" : "Save address"}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Use 3–40 lowercase letters, numbers or hyphens. A taken or reserved name is refused.
          </p>
        </form>
      </CardContent>

      <ConfirmDialog
        open={pending !== null}
        onClose={() => !save.isPending && setPending(null)}
        onConfirm={() => pending && save.mutate(pending)}
        loading={save.isPending}
        title="Change your portal address?"
        description={`The old address stops working at once, so share ${pending}${suffix ?? ""} with your customers instead.`}
        confirmLabel="Change address"
      />
    </Card>
  );
}
