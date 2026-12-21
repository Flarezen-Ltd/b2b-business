"use client";

/* eslint-disable @next/next/no-img-element -- logo previews are blob: or API-hosted URLs */
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Check, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCroppedLogo } from "@/components/shared/logo";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { FormError, TextField } from "@/components/shared/fields";
import { FileField } from "@/components/shared/file-field";
import { useAppMutation } from "@/hooks/use-app-mutation";
import { useObjectUrl } from "@/hooks/use-object-url";
import { brandApi } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { applyApiErrors } from "@/lib/api/form-errors";
import { qk } from "@/lib/api/keys";
import { contrastOn, isHexColor, resolveAsset } from "@/lib/utils/format";
import { FILE_RULES, schemas } from "@/lib/validation";
import type { Branding } from "@/types/api";

const DEFAULT_COLOR = "#0066ff";
const PRESETS = ["#0066ff", "#7c3aed", "#db2777", "#ea580c", "#059669", "#0f766e"];
const FIELDS = ["portal_name", "support_email", "brand_color"] as const;
const FILES = ["logo", "logo_dark", "favicon"] as const;
type FileKey = (typeof FILES)[number];

export function BrandingCard({ branding, hostname }: { branding: Branding; hostname?: string }) {
  const qc = useQueryClient();
  // A File replaces the saved one, "" removes it, and null or nothing leaves it alone.
  const [files, setFiles] = useState<Partial<Record<FileKey, File | "" | null>>>({});
  const [fileErrors, setFileErrors] = useState<Partial<Record<FileKey, string>>>({});
  const picked = (key: FileKey) => files[key] || null;
  const logo = picked("logo");
  const pickFile = (key: FileKey) => (file: File | null) => setFiles((f) => ({ ...f, [key]: file }));
  const remove = (key: FileKey) => (removed: boolean) => setFiles((f) => ({ ...f, [key]: removed ? "" : null }));
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    reset,
    formState: { errors, dirtyFields, isDirty },
  } = useForm({
    resolver: zodResolver(schemas.branding),
    values: {
      portal_name: branding.portal_name ?? "",
      support_email: branding.support_email ?? "",
      brand_color: branding.brand_color ?? "",
    },
    resetOptions: { keepDirtyValues: true },
  });
  const [name, email, color] = useWatch({
    control,
    name: ["portal_name", "support_email", "brand_color"],
  });

  const preview = useObjectUrl(logo);
  const logoSrc = useCroppedLogo(preview ?? (files.logo === "" ? null : resolveAsset(branding.logo)));
  const swatch = isHexColor(color) ? color : DEFAULT_COLOR;

  const save = useAppMutation({
    mutationFn: brandApi.updateBranding,
    successMessage: "Branding saved.",
    silent: true,
  });

  const submit = handleSubmit((values) => {
    setFormError(null);
    setFileErrors({});
    // Partial update: only send what actually changed.
    const form = new FormData();
    for (const key of FIELDS) {
      if (dirtyFields[key] && !(key === "brand_color" && !values[key])) form.set(key, values[key]);
    }
    for (const key of FILES) {
      const file = files[key];
      if (file != null) form.set(key, file);
    }
    save.mutate(form, {
      onSuccess: async () => {
        setFiles({});
        reset(values);
        await qc.invalidateQueries({ queryKey: qk.brand });
      },
      onError: (e) => {
        if (e instanceof ApiError) setFileErrors(e.fieldErrors);
        setFormError(applyApiErrors(e, setError, [...FIELDS, ...FILES]));
      },
    });
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Branding</CardTitle>
        <CardDescription>How your customer portal looks.</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form onSubmit={submit} noValidate className="space-y-4">
          <FormError message={formError} />
          <TextField
            label="Portal name"
            placeholder="ABCD Cloud"
            maxLength={100}
            error={errors.portal_name?.message}
            {...register("portal_name")}
          />
          <TextField
            label="Support email"
            type="email"
            placeholder="support@example.com"
            error={errors.support_email?.message}
            {...register("support_email")}
          />
          <div className="flex items-start gap-3">
            <TextField
              label="Brand colour"
              placeholder="#2DD4BF"
              maxLength={7}
              spellCheck={false}
              containerClassName="flex-1"
              error={errors.brand_color?.message}
              {...register("brand_color")}
            />
            <input
              type="color"
              aria-label="Pick brand colour"
              value={swatch}
              onChange={(e) =>
                setValue("brand_color", e.target.value, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              className="mt-[23px] h-11 w-14 shrink-0 cursor-pointer rounded-xl border bg-muted p-1"
            />
          </div>
          <div role="group" aria-label="Colour suggestions" className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                aria-label={`Use ${preset}`}
                aria-pressed={color.toLowerCase() === preset}
                onClick={() => setValue("brand_color", preset, { shouldDirty: true, shouldValidate: true })}
                className="grid size-8 place-items-center rounded-full text-white ring-offset-2 ring-offset-card transition-transform aria-pressed:ring-2 aria-pressed:ring-primary"
                style={{ background: preset }}
              >
                {color.toLowerCase() === preset && <Check className="size-4" />}
              </button>
            ))}
          </div>
          <FileField
            label="Light mode logo"
            rule={FILE_RULES.logo}
            file={logo}
            error={fileErrors.logo}
            onChange={pickFile("logo")}
            hint="Square, at least 256 × 256 px, transparent background"
            current={resolveAsset(branding.logo)}
            removed={files.logo === ""}
            onRemovedChange={remove("logo")}
          />
          <FileField
            label="Dark mode logo"
            rule={FILE_RULES.logo}
            file={picked("logo_dark")}
            error={fileErrors.logo_dark}
            onChange={pickFile("logo_dark")}
            hint="Square, like the light logo; that one is used if empty"
            current={resolveAsset(branding.logo_dark)}
            removed={files.logo_dark === ""}
            onRemovedChange={remove("logo_dark")}
            dark
          />
          <FileField
            label="Favicon"
            rule={FILE_RULES.favicon}
            file={picked("favicon")}
            error={fileErrors.favicon}
            onChange={pickFile("favicon")}
            hint="Browser tab icon, square, at least 64 × 64 px"
            current={resolveAsset(branding.favicon)}
            removed={files.favicon === ""}
            onRemovedChange={remove("favicon")}
          />
          <Button
            type="submit"
            className="w-full"
            loading={save.isPending}
            disabled={!isDirty && !FILES.some((key) => files[key] != null)}
          >
            Save branding
          </Button>
        </form>

        <div>
          <p className="mb-1.5 text-xs font-medium">Live preview</p>
          <div aria-hidden className="overflow-hidden rounded-xl border bg-white text-slate-900 shadow-xs">
            <div className="flex items-center gap-1.5 border-b border-slate-200 bg-slate-100 px-3 py-2">
              <span className="size-2.5 rounded-full bg-rose-400" />
              <span className="size-2.5 rounded-full bg-amber-400" />
              <span className="size-2.5 rounded-full bg-emerald-400" />
              <span className="ml-2 flex min-w-0 flex-1 items-center gap-1 rounded-md bg-white px-2 py-0.5 text-xs text-slate-500">
                <Lock className="size-3 shrink-0" />
                <span className="truncate">{hostname ?? "portal.example.com"}</span>
              </span>
            </div>
            <div className="h-1.5 transition-colors duration-500" style={{ background: swatch }} />
            <div className="space-y-3 p-6">
              {logoSrc ? (
                <span className="flex h-10 items-center gap-2.5">
                  <img src={logoSrc} alt="" className="aspect-square h-full object-contain" />
                  <span className="truncate text-lg font-semibold">{name || "Your portal"}</span>
                </span>
              ) : (
                <p className="text-xl font-semibold">{name || "Your portal"}</p>
              )}
              <p className="text-sm font-semibold">Sign in to {name || "your portal"}</p>
              <div className="h-9 rounded-lg border border-slate-200 bg-slate-50" />
              <div className="h-9 rounded-lg border border-slate-200 bg-slate-50" />
              <div
                className="grid h-10 place-items-center rounded-lg text-sm font-semibold transition-colors duration-500"
                style={{ background: swatch, color: contrastOn(swatch) }}
              >
                Sign in
              </div>
              <p className="break-all text-center text-xs text-slate-500">{email || "support@example.com"}</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
