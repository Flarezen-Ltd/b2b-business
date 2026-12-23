"use client";

import { FormSkeleton, CardGridSkeleton } from "@/components/shared/loading";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Rocket, TriangleAlert, Wallet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Chips } from "@/components/shared/chips";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { FormError, TextField } from "@/components/shared/fields";
import { ErrorState } from "@/components/shared/states";
import { useAppMutation } from "@/hooks/use-app-mutation";
import { useBalance } from "@/features/wallet/queries";
import { useOfferedPackages } from "@/features/packages/queries";
import { useOsImages } from "./queries";
import { serverApi } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { applyApiErrors } from "@/lib/api/form-errors";
import { qk } from "@/lib/api/keys";
import { cn } from "@/lib/utils/cn";
import { formatMoney, formatPrice, toFine, toMinor } from "@/lib/utils/money";
import { schemas, CYCLES } from "@/lib/validation";
import type { CustomerPackage, DeployInput, OsImage } from "@/types/api";
import { CYCLE_LABEL, CYCLE_UNIT, PROCESSOR_LABEL, REGION_LABEL, type Cycle } from "@/features/packages/parts";
import { OsPicker } from "./os-picker";

interface Props {
  open: boolean;
  onClose: () => void;
  /** Opens with this plan already chosen, e.g. from the Packages page. */
  packageId?: number;
  cycle?: Cycle;
}

export function DeployDialog({ open, onClose, packageId, cycle }: Props) {
  const [busy, setBusy] = useState(false);
  const formId = useId();
  const [canSubmit, setCanSubmit] = useState(false);
  // Closing mid-request would hide whether the money was taken.
  const close = () => {
    if (!busy) onClose();
  };
  return (
    <ModalDialog
      open={open}
      onClose={close}
      title="Deploy a server"
      description="Pick a plan and an operating system. It is paid from your wallet."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={busy} disabled={!canSubmit}>
            {!busy && <Rocket className="size-4" />}
            Deploy server
          </Button>
        </>
      }
    >
      <DeployForm
        formId={formId}
        packageId={packageId}
        initialCycle={cycle}
        onClose={onClose}
        onBusy={setBusy}
        onReady={setCanSubmit}
      />
    </ModalDialog>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="flex items-center gap-2.5 text-sm font-semibold">
        <span className="grid size-6 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
          {n}
        </span>
        {title}
      </h3>
      {children}
    </section>
  );
}

function yearlySaving(item: CustomerPackage): number | null {
  const [month, year] = [toFine(item.price_monthly), toFine(item.price_yearly)];
  if (!item.price_monthly || !item.price_yearly || month <= 0) return null;
  const saving = Math.round((1 - year / (month * 12)) * 100);
  return saving >= 1 ? saving : null;
}

function DeployForm({
  formId,
  packageId,
  initialCycle = "monthly",
  onClose,
  onBusy,
  onReady,
}: {
  formId: string;
  packageId?: number;
  initialCycle?: Cycle;
  onClose: () => void;
  onBusy: (busy: boolean) => void;
  onReady: (ready: boolean) => void;
}) {
  const qc = useQueryClient();
  const router = useRouter();
  const packages = useOfferedPackages();
  const images = useOsImages("customer");
  const balance = useBalance("customer");

  const plans = useMemo(
    () => (packages.data ?? []).filter((p) => !p.pre_order && (p.price_monthly !== null || p.price_yearly !== null)),
    [packages.data],
  );
  const [picked, setPicked] = useState<number | null>(packageId ?? null);
  const [cyclePicked, setCyclePicked] = useState<Cycle>(initialCycle);
  const [osId, setOsId] = useState<number | null>(null);
  const [autoRenew, setAutoRenew] = useState(true);
  const autoRenewId = useId();
  const [formError, setFormError] = useState<string | null>(null);
  const [missing, setMissing] = useState<{ plan?: string; os?: string }>({});

  // Nothing asked for: start on the first plan. A plan that is gone is never swapped for another one.
  const plan = picked === null ? plans[0] : plans.find((p) => p.id === picked);
  const planError = missing.plan ?? (plan ? undefined : "That plan is no longer available. Choose another one.");
  const cycle: Cycle =
    plan && plan[`price_${cyclePicked}`] === null
      ? (CYCLES.find((c) => plan[`price_${c}`] !== null) ?? cyclePicked)
      : cyclePicked;
  const price = plan?.[`price_${cycle}`] ?? null;
  const cost = price === null ? 0 : toMinor(price);
  const have = balance.data ? toMinor(balance.data.balance) : null;
  const currency = balance.data?.currency ?? "BDT";
  const short = have !== null && cost > have;

  const os: OsImage | undefined = images.data?.find((i) => i.value === osId);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schemas.deployServer),
    defaultValues: { hostname: "" },
  });

  const ready = Boolean(plan && price !== null && images.data?.length && have !== null && !short);
  // Reported to the footer button.
  useReady(ready, onReady);

  const deploy = useAppMutation({
    mutationFn: (body: DeployInput) => serverApi.deploy(body),
    silent: true,
    onSuccess: (server) => {
      toast.success(`${server.hostname} is being set up.`);
      onClose();
      router.push(`/services/${server.id}`);
    },
    onError: (e) => {
      const message = applyApiErrors(e, setError, ["hostname"]);
      const unsure = !(e instanceof ApiError) || e.status >= 500;
      setFormError(
        message && unsure
          ? `${message} Check your servers and wallet before trying again, so you are not charged twice.`
          : message,
      );
      if (e instanceof ApiError) {
        if (e.fieldErrors.package_id) setMissing((m) => ({ ...m, plan: e.fieldErrors.package_id }));
        if (e.fieldErrors.os_image) setMissing((m) => ({ ...m, os: e.fieldErrors.os_image }));
        if (e.fieldErrors.cycle) setFormError(e.fieldErrors.cycle);
      }
    },
    onSettled: () => {
      onBusy(false);
      return Promise.all([
        qc.invalidateQueries({ queryKey: qk.servers }),
        qc.invalidateQueries({ queryKey: qk.wallet("customer") }),
      ]);
    },
  });

  const submit = handleSubmit((values) => {
    if (!plan || !os || price === null || deploy.isPending) return;
    setFormError(null);
    onBusy(true);
    deploy.mutate({
      package_id: plan.id,
      cycle,
      hostname: values.hostname.trim().toLowerCase(),
      os_image: os.value,
      auto_renew: autoRenew,
    });
  });

  if (packages.isPending || images.isPending) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading">
        <FormSkeleton fields={2} />
        <CardGridSkeleton count={4} className="grid-cols-2 sm:grid-cols-4 xl:grid-cols-4" />
      </div>
    );
  }
  if (packages.isError) return <ErrorState error={packages.error} onRetry={() => packages.refetch()} />;
  if (images.isError) return <ErrorState error={images.error} onRetry={() => images.refetch()} />;
  if (!plans.length) {
    return (
      <p
        role="status"
        className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground"
      >
        There is no plan you can deploy right now. Plans on pre-order can&apos;t be deployed yet.
      </p>
    );
  }

  return (
    <form
      id={formId}
      onSubmit={(e) => {
        // The picks are checked first, so that every problem shows at once.
        setMissing({
          plan: plan ? undefined : "Choose a plan",
          os: os ? undefined : "Choose an operating system",
        });
        return submit(e);
      }}
      noValidate
      className="space-y-7"
    >
      <FormError message={formError} />

      <Step n={1} title="Choose a plan">
        <Chips
          label="Billing cycle"
          value={cycle}
          onChange={setCyclePicked}
          options={CYCLES.map((c) => ({
            value: c,
            label:
              c === "yearly" && plan && yearlySaving(plan)
                ? `${CYCLE_LABEL[c]} · save ${yearlySaving(plan)}%`
                : CYCLE_LABEL[c],
          }))}
        />
        <div role="radiogroup" aria-label="Plan" className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {plans.map((item) => {
            const value = item[`price_${cycle}`];
            const selected = item.id === plan?.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={value === null}
                onClick={() => {
                  setPicked(item.id);
                  setMissing((m) => ({ ...m, plan: undefined }));
                }}
                className={cn(
                  "relative rounded-xl border p-3.5 text-left transition-all disabled:cursor-not-allowed disabled:opacity-50",
                  selected
                    ? "border-primary bg-primary/10 shadow-[0_0_0_3px_color-mix(in_srgb,var(--primary)_18%,transparent)]"
                    : "border-border hover:border-primary/50",
                )}
              >
                {selected && (
                  <span className="absolute right-3 top-3 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
                    <Check className="size-3.5" />
                  </span>
                )}
                <span className="block truncate pr-7 font-semibold">{item.name}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  {item.vcpu} vCPU · {item.memory_gb} GB RAM · {item.storage_gb} GB NVMe
                </span>
                <span className="block text-xs text-muted-foreground">
                  {PROCESSOR_LABEL[item.processor]} · {REGION_LABEL[item.region]}
                </span>
                <span className="mt-2 block text-lg font-semibold tabular-nums">
                  {value === null ? (
                    <span className="text-sm font-normal text-muted-foreground">Not offered {cycle}</span>
                  ) : (
                    <>
                      {formatPrice(toFine(value))}
                      <span className="text-xs font-normal text-muted-foreground"> /{CYCLE_UNIT[cycle]}</span>
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>
        {planError && (
          <p role="alert" className="text-xs text-destructive">
            {planError}
          </p>
        )}
      </Step>

      <Step n={2} title="Choose an operating system">
        <OsPicker
          images={images.data ?? []}
          value={osId}
          error={missing.os}
          onChange={(value) => {
            setOsId(value);
            setMissing((m) => ({ ...m, os: undefined }));
          }}
        />
      </Step>

      <Step n={3} title="Name it">
        <TextField
          label="Hostname"
          placeholder="web1.example.com"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={253}
          required
          error={errors.hostname?.message}
          {...register("hostname")}
        />
      </Step>

      <section aria-label="Order summary" className="space-y-2 rounded-xl border bg-muted/40 p-4 text-sm">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-muted-foreground">
            {plan?.name ?? "Plan"} · {CYCLE_LABEL[cycle]}
            {os ? ` · ${os.family}` : ""}
          </span>
          <span className="text-xl font-semibold tabular-nums">
            {price === null ? "—" : formatMoney(cost, currency)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-border pt-2">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Wallet className="size-3.5" aria-hidden /> Wallet balance
          </span>
          <span className="tabular-nums">{have === null ? "…" : formatMoney(have, currency)}</span>
        </div>
        {have !== null && !short && price !== null && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">After this order</span>
            <span className="font-semibold tabular-nums">{formatMoney(have - cost, currency)}</span>
          </div>
        )}
        {balance.isError && (
          <p role="alert" className="text-xs text-destructive">
            We couldn&apos;t read your balance.{" "}
            <button type="button" className="underline" onClick={() => balance.refetch()}>
              Try again
            </button>
          </p>
        )}
        {short && have !== null && (
          <p
            role="alert"
            className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-destructive/10 px-3 py-2 text-destructive"
          >
            <TriangleAlert className="size-4 shrink-0" aria-hidden />
            <span>You need {formatMoney(cost - have, currency)} more.</span>
            <Link href="/wallet" className="font-semibold underline" onClick={onClose}>
              Add funds
            </Link>
          </p>
        )}
        <div className="flex items-start justify-between gap-4 border-t border-border pt-3">
          <label htmlFor={autoRenewId} className="min-w-0 text-xs text-muted-foreground">
            <span className="block text-sm font-medium text-foreground">Auto-renew</span>
            {autoRenew
              ? `Renews at this price every ${CYCLE_UNIT[cycle]}. If your balance can't cover it, the server is suspended.`
              : "The server is suspended at its due date, without a charge."}
          </label>
          <Switch id={autoRenewId} checked={autoRenew} onCheckedChange={setAutoRenew} />
        </div>
      </section>
    </form>
  );
}

/** Tells the footer button whether the form can be sent. */
function useReady(ready: boolean, report: (ready: boolean) => void) {
  useEffect(() => {
    report(ready);
  }, [ready, report]);
}
