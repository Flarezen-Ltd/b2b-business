"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, RefreshCw, XCircle } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent } from "@/components/ui/card";
import { CopyButton } from "@/components/shared/copy-button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormError, TextField } from "@/components/shared/fields";
import { useAppMutation } from "@/hooks/use-app-mutation";
import { brandApi } from "@/lib/api/endpoints";
import { applyApiErrors } from "@/lib/api/form-errors";
import { qk } from "@/lib/api/keys";
import { formatDate } from "@/lib/utils/format";
import { schemas } from "@/lib/validation";
import type { Domain, DomainCheck } from "@/types/api";

function CheckLine({ ok, label }: { ok: boolean; label: string }) {
  const Icon = ok ? CheckCircle2 : XCircle;
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-sm font-medium ${ok ? "text-success" : "text-destructive"}`}
    >
      <Icon className="size-4" />
      {label} {ok ? "found" : "not found yet"}
    </span>
  );
}

/** Locally a `.localhost` target is reached on the dev server's port. */
const copyValue = (value: string) =>
  value.endsWith(".localhost") && window.location.port ? `${value}:${window.location.port}` : value;

export function DomainCard({ domain }: { domain: Domain | null }) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: qk.brand });
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingHost, setPendingHost] = useState<string | null>(null);
  const [checks, setChecks] = useState<DomainCheck | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schemas.domain),
    values: { hostname: domain?.hostname ?? "" },
    resetOptions: { keepDirtyValues: true },
  });

  const save = useAppMutation({
    mutationFn: brandApi.setDomain,
    successMessage: "Domain saved. Now add the DNS records.",
    silent: true,
    onSuccess: (_, hostname) => {
      reset({ hostname }, { keepDirtyValues: false });
      setChecks(null);
      return refresh();
    },
    onError: (e) => setFormError(applyApiErrors(e, setError, ["hostname"])),
    onSettled: () => setPendingHost(null),
  });

  const verify = useAppMutation({
    mutationFn: brandApi.verifyDomain,
    onSuccess: (result) => {
      setChecks(result);
      return refresh();
    },
  });

  const submit = handleSubmit(({ hostname }) => {
    setFormError(null);
    // Changing the domain takes the current portal offline until it is verified again.
    if (domain && hostname !== domain.hostname) setPendingHost(hostname);
    else save.mutate(hostname);
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Custom domain</CardTitle>
        <CardDescription>Optional. Once verified, your free portal address sends visitors here.</CardDescription>
        <CardAction>{domain && <StatusBadge status={domain.status} />}</CardAction>
      </CardHeader>
      <CardContent className="space-y-5">
        <form onSubmit={submit} noValidate className="space-y-3">
          <FormError message={formError} />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <TextField
              label="Domain"
              placeholder="dash.example.com"
              autoCapitalize="none"
              spellCheck={false}
              containerClassName="flex-1"
              error={errors.hostname?.message}
              {...register("hostname")}
            />
            <Button type="submit" size="lg" className="h-11 sm:mt-[23px]" loading={save.isPending}>
              Save domain
            </Button>
          </div>
        </form>

        {domain && (
          <>
            <div>
              <h4 className="text-sm font-semibold">Add these DNS records</h4>
              <p className="mb-3 text-xs text-muted-foreground">
                Create them at your domain provider. Changes can take a while to appear.
              </p>
              <ul className="space-y-2">
                {domain.records.map((record) => (
                  <li
                    key={`${record.type}-${record.name}-${record.value}`}
                    className="grid grid-cols-1 gap-2 rounded-xl border bg-muted/40 p-3 transition-colors hover:border-primary/45 sm:grid-cols-[72px_1fr_1fr] sm:items-center"
                  >
                    <span className="w-fit rounded-md bg-primary/12 px-2 py-1 font-mono text-xs font-semibold text-brand-ink">
                      {record.type}
                    </span>
                    {(["name", "value"] as const).map((key) => (
                      <div key={key} className="flex min-w-0 items-center gap-1">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs uppercase tracking-wide text-muted-foreground">{key}</p>
                          <p className="break-all font-mono text-xs">{record[key] || "—"}</p>
                        </div>
                        {record[key] && <CopyButton value={copyValue(record[key])} label={`${record.type} ${key}`} />}
                      </div>
                    ))}
                  </li>
                ))}
              </ul>
            </div>

            {checks && (
              <div role="status" className="flex flex-wrap gap-x-6 gap-y-2 rounded-xl border p-3">
                <CheckLine ok={checks.cname_ok} label="CNAME" />
                <CheckLine ok={checks.txt_ok} label="TXT" />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">Last checked: {formatDate(domain.last_checked_at)}</p>
              <Button variant="outline" className="group" onClick={() => verify.mutate()} loading={verify.isPending}>
                {!verify.isPending && <RefreshCw className="size-4 transition-transform duration-500" />}
                Verify DNS
              </Button>
            </div>
          </>
        )}
      </CardContent>

      <ConfirmDialog
        open={pendingHost !== null}
        onClose={() => setPendingHost(null)}
        onConfirm={() => pendingHost && save.mutate(pendingHost)}
        title="Change your portal domain?"
        description={`You'll need new DNS records for ${pendingHost}, and visitors won't be sent to it until it's verified again. Your free portal address keeps working meanwhile.`}
        confirmLabel="Change domain"
        loading={save.isPending}
      />
    </Card>
  );
}
