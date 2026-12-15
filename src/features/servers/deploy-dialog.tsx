"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Check, KeyRound, Rocket, Search, TriangleAlert, Wallet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Chips } from "@/components/ui/chips";
import { Dialog } from "@/components/ui/dialog";
import { FormError, TextareaField, TextField } from "@/components/ui/fields";
import { Skeleton } from "@/components/ui/spinner";
import { ErrorState } from "@/components/ui/states";
import { useAppMutation } from "@/hooks/use-app-mutation";
import { useBalance, useOfferedPackages, useOsImages } from "@/hooks/queries";
import { serverApi } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { applyApiErrors } from "@/lib/api/form-errors";
import { qk } from "@/lib/api/keys";
import { cn } from "@/lib/utils/cn";
import { formatMoney, formatPrice, toFine, toMinor } from "@/lib/utils/money";
import { schemas, CYCLES } from "@/lib/validation";
import type { CustomerPackage, DeployInput, OsImage } from "@/types/api";
import { CYCLE_LABEL, CYCLE_UNIT, PROCESSOR_LABEL, REGION_LABEL, type Cycle } from "@/features/packages/parts";
import { OsIcon } from "./parts";

interface Props {
  open: boolean;
  onClose: () => void;
  /** Opens with this plan already chosen, e.g. from the Packages page. */
  packageId?: number;
}

export function DeployDialog({ open, onClose, packageId }: Props) {
  const [busy, setBusy] = useState(false);
  const formId = useId();
  const [canSubmit, setCanSubmit] = useState(false);
  // Closing mid-request would hide whether the money was taken.
  const close = () => {
    if (!busy) onClose();
  };
  return (
    <Dialog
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
      <DeployForm formId={formId} packageId={packageId} onClose={onClose} onBusy={setBusy} onReady={setCanSubmit} />
    </Dialog>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="flex items-center gap-2.5 text-sm font-semibold">
        <span className="grid size-6 place-items-center rounded-full bg-brand-gradient text-xs font-bold text-brand-fg">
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
  onClose,
  onBusy,
  onReady,
}: {
  formId: string;
  packageId?: number;
  onClose: () => void;
  onBusy: (busy: boolean) => void;
  onReady: (ready: boolean) => void;
}) {
  const qc = useQueryClient();
  const router = useRouter();
  const packages = useOfferedPackages();
  const images = useOsImages();
  const balance = useBalance("customer");

  const plans = useMemo(
    () => (packages.data ?? []).filter((p) => !p.pre_order && (p.price_monthly !== null || p.price_yearly !== null)),
    [packages.data],
  );
  const [picked, setPicked] = useState<number | null>(packageId ?? null);
  const [cyclePicked, setCyclePicked] = useState<Cycle>("monthly");
  const [osId, setOsId] = useState<number | null>(null);
  const [family, setFamily] = useState("all");
  const [search, setSearch] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [missing, setMissing] = useState<{ plan?: string; os?: string }>({});

  // A plan that is gone (or not deployable) falls back to the first one; a cycle it lacks, to the other.
  const plan = plans.find((p) => p.id === picked) ?? plans[0];
  const cycle: Cycle =
    plan && plan[`price_${cyclePicked}`] === null
      ? (CYCLES.find((c) => plan[`price_${c}`] !== null) ?? cyclePicked)
      : cyclePicked;
  const price = plan?.[`price_${cycle}`] ?? null;
  const cost = price === null ? 0 : toMinor(price);
  const have = balance.data ? toMinor(balance.data.balance) : null;
  const currency = balance.data?.currency ?? "BDT";
  const short = have !== null && cost > have;

  const families = useMemo(() => [...new Set((images.data ?? []).map((i) => i.family))].sort(), [images.data]);
  const visibleImages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (images.data ?? []).filter(
      (i) => (family === "all" || i.family === family) && (!q || i.label.toLowerCase().includes(q)),
    );
  }, [images.data, family, search]);
  const os: OsImage | undefined = images.data?.find((i) => i.value === osId);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schemas.deployServer),
    defaultValues: { hostname: "", ssh_key: "" },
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
      router.push(`/customer/servers/${server.id}`);
    },
    onError: (e) => {
      const message = applyApiErrors(e, setError, ["hostname", "ssh_key"]);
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
      ...(values.ssh_key ? { ssh_key: values.ssh_key } : {}),
    });
  });

  if (packages.isPending || images.isPending) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading">
        <Skeleton className="h-24" />
        <Skeleton className="h-40" />
        <Skeleton className="h-20" />
      </div>
    );
  }
  if (packages.isError) return <ErrorState error={packages.error} onRetry={() => packages.refetch()} />;
  if (images.isError) return <ErrorState error={images.error} onRetry={() => images.refetch()} />;
  if (!plans.length) {
    return (
      <p role="status" className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">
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
        <div role="radiogroup" aria-label="Plan" className="grid gap-2.5 sm:grid-cols-2">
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
                    ? "border-brand-1 bg-brand-1/10 shadow-[0_0_0_3px_color-mix(in_srgb,var(--brand-1)_18%,transparent)]"
                    : "border-line hover:-translate-y-0.5 hover:border-brand-1/50",
                )}
              >
                {selected && (
                  <span className="absolute right-3 top-3 grid size-5 animate-pop place-items-center rounded-full bg-brand-gradient text-brand-fg">
                    <Check className="size-3.5" />
                  </span>
                )}
                <span className="block truncate pr-7 font-semibold">{item.name}</span>
                <span className="mt-0.5 block text-xs text-muted">
                  {item.vcpu} vCPU · {item.memory_gb} GB RAM · {item.storage_gb} GB NVMe
                </span>
                <span className="block text-xs text-muted">
                  {PROCESSOR_LABEL[item.processor]} · {REGION_LABEL[item.region]}
                </span>
                <span className="mt-2 block font-display text-lg font-semibold tabular-nums">
                  {value === null ? (
                    <span className="text-sm font-normal text-muted">Not offered {cycle}</span>
                  ) : (
                    <>
                      {formatPrice(toFine(value))}
                      <span className="text-xs font-normal text-muted"> /{CYCLE_UNIT[cycle]}</span>
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>
        {missing.plan && (
          <p role="alert" className="text-xs text-danger">
            {missing.plan}
          </p>
        )}
      </Step>

      <Step n={2} title="Choose an operating system">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-48 flex-1 sm:max-w-xs">
            <Search
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
            />
            <TextField
              type="search"
              aria-label="Search operating systems"
              placeholder="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 pl-9"
            />
          </div>
          {families.length > 1 && (
            <Chips
              label="Family"
              value={family}
              onChange={setFamily}
              options={[{ value: "all", label: "All" }, ...families.map((f) => ({ value: f, label: f }))]}
            />
          )}
        </div>
        {visibleImages.length ? (
          <div
            role="radiogroup"
            aria-label="Operating system"
            className="grid max-h-64 gap-2 overflow-y-auto pr-1 sm:grid-cols-2"
          >
            {visibleImages.map((image) => {
              const selected = image.value === osId;
              return (
                <button
                  key={image.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setOsId(image.value);
                    setMissing((m) => ({ ...m, os: undefined }));
                  }}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border p-2.5 text-left transition-all",
                    selected
                      ? "border-brand-1 bg-brand-1/10"
                      : "border-line hover:-translate-y-0.5 hover:border-brand-1/50",
                  )}
                >
                  <OsIcon src={image.icon} label={image.family} className="size-10" />
                  <span className="min-w-0 flex-1 text-sm leading-snug">{image.label}</span>
                  {selected && <Check className="size-4 shrink-0 animate-pop text-brand-ink" />}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-muted">
            No operating system matches your search.
          </p>
        )}
        {missing.os && (
          <p role="alert" className="text-xs text-danger">
            {missing.os}
          </p>
        )}
      </Step>

      <Step n={3} title="Name it and add a key">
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
        <TextareaField
          label="SSH public key (optional)"
          placeholder="ssh-ed25519 AAAA… you@laptop"
          autoComplete="off"
          spellCheck={false}
          rows={3}
          className="font-mono text-xs"
          error={errors.ssh_key?.message}
          hint="Installed on the server so you can log in without a password."
          {...register("ssh_key")}
        />
        <p className="flex items-center gap-1.5 text-xs text-muted">
          <KeyRound className="size-3.5 shrink-0" aria-hidden /> Never paste a private key.
        </p>
      </Step>

      <section
        aria-label="Order summary"
        className="space-y-2 rounded-xl border border-line bg-surface-2/40 p-4 text-sm"
      >
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-muted">
            {plan?.name ?? "Plan"} · {CYCLE_LABEL[cycle]}
            {os ? ` · ${os.family}` : ""}
          </span>
          <span className="font-display text-xl font-semibold tabular-nums">
            {price === null ? "—" : formatMoney(cost, currency)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-line pt-2">
          <span className="flex items-center gap-1.5 text-muted">
            <Wallet className="size-3.5" aria-hidden /> Wallet balance
          </span>
          <span className="tabular-nums">{have === null ? "…" : formatMoney(have, currency)}</span>
        </div>
        {have !== null && !short && price !== null && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted">After this order</span>
            <span className="font-semibold tabular-nums">{formatMoney(have - cost, currency)}</span>
          </div>
        )}
        {balance.isError && (
          <p role="alert" className="text-xs text-danger">
            We couldn&apos;t read your balance.{" "}
            <button type="button" className="underline" onClick={() => balance.refetch()}>
              Try again
            </button>
          </p>
        )}
        {short && have !== null && (
          <p
            role="alert"
            className="flex animate-fade-up flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-danger/10 px-3 py-2 text-danger"
          >
            <TriangleAlert className="size-4 shrink-0" aria-hidden />
            <span>You need {formatMoney(cost - have, currency)} more.</span>
            <Link href="/customer/wallet" className="font-semibold underline" onClick={onClose}>
              Add funds
            </Link>
          </p>
        )}
        <p className="pt-1 text-xs text-muted">
          It renews automatically at this price every {CYCLE_UNIT[cycle]}. If your balance can&apos;t cover a renewal,
          the server is suspended.
        </p>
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
