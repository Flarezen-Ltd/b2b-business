"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Rocket, TriangleAlert, Wallet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { CardGridSkeleton, FormSkeleton } from "@/components/shared/loading";
import { Chips } from "@/components/shared/chips";
import { FormError, TextField } from "@/components/shared/fields";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useAppMutation } from "@/hooks/use-app-mutation";
import { useCatalog } from "@/features/packages/queries";
import { CYCLE_LABEL, CYCLE_UNIT, PROCESSOR_LABEL, REGION_LABEL, type Cycle } from "@/features/packages/parts";
import { OsPicker } from "@/features/servers/os-picker";
import { useOsImages } from "@/features/servers/queries";
import { useBalance } from "@/features/wallet/queries";
import { serverApi } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { applyApiErrors } from "@/lib/api/form-errors";
import { qk } from "@/lib/api/keys";
import { cn } from "@/lib/utils/cn";
import { formatMoney, formatPrice, toFine, toMinor } from "@/lib/utils/money";
import { CYCLES, schemas } from "@/lib/validation";
import type { CatalogPackage, CompanyCustomer, DeployForCustomerInput } from "@/types/api";

/** An enabled plan with the price the customer pays and what it costs the reseller per cycle. */
interface Plan {
  id: number;
  name: string;
  item: CatalogPackage;
  price: Record<Cycle, string | null>;
  cost: Record<Cycle, string | null>;
}

const toPlan = (item: CatalogPackage, atCost: boolean): Plan | null => {
  const mine = item.mine;
  if (!mine?.is_enabled || item.pre_order) return null;
  return {
    id: item.id,
    name: mine.name,
    item,
    price: atCost ? item.cost : { monthly: mine.price_monthly, yearly: mine.price_yearly },
    cost: { monthly: item.cost.monthly, yearly: item.cost.yearly },
  };
};

/** Orders a service for a customer, or for the owner (`customer` null) at cost from their own wallet. */
export function OrderServiceDialog({
  customer,
  open,
  onClose,
}: {
  customer: CompanyCustomer | null;
  open: boolean;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const formId = useId();
  // Closing mid-request would hide whether the order went through.
  const close = () => {
    if (!busy) onClose();
  };
  return (
    <ModalDialog
      open={open}
      onClose={close}
      title="Order a service"
      description={
        customer
          ? `For ${customer.full_name || customer.email}. It is charged from their wallet.`
          : "For yourself, at your cost. It is paid from your MetroVPS wallet."
      }
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={busy} disabled={!ready}>
            {!busy && <Rocket className="size-4" />}
            Place order
          </Button>
        </>
      }
    >
      <OrderForm formId={formId} customer={customer} onClose={onClose} onBusy={setBusy} onReady={setReady} />
    </ModalDialog>
  );
}

function OrderForm({
  formId,
  customer,
  onClose,
  onBusy,
  onReady,
}: {
  formId: string;
  customer: CompanyCustomer | null;
  onClose: () => void;
  onBusy: (busy: boolean) => void;
  onReady: (ready: boolean) => void;
}) {
  const qc = useQueryClient();
  const own = customer === null;
  const router = useRouter();
  const catalog = useCatalog();
  const images = useOsImages("provider");
  const balance = useBalance("provider");

  const plans = useMemo(
    () =>
      (catalog.data ?? [])
        .map((item) => toPlan(item, own))
        .filter((p): p is Plan => p !== null && (p.price.monthly !== null || p.price.yearly !== null)),
    [catalog.data, own],
  );
  const [picked, setPicked] = useState<number | null>(null);
  const [cyclePicked, setCyclePicked] = useState<Cycle>("monthly");
  const [osId, setOsId] = useState<number | null>(null);
  const accountDefault = customer?.auto_renew ?? true;
  const [autoRenew, setAutoRenew] = useState(accountDefault);
  const autoRenewId = useId();
  const [formError, setFormError] = useState<string | null>(null);
  const [missing, setMissing] = useState<{ plan?: string; os?: string }>({});

  const plan = plans.find((p) => p.id === picked) ?? plans[0];
  const cycle: Cycle =
    plan && plan.price[cyclePicked] === null
      ? (CYCLES.find((c) => plan.price[c] !== null) ?? cyclePicked)
      : cyclePicked;
  const price = plan?.price[cycle] ?? null;
  const cost = plan?.cost[cycle] ?? null;
  const have = balance.data ? toMinor(balance.data.balance) : null;
  const currency = balance.data?.currency ?? "BDT";
  const short = have !== null && cost !== null && toMinor(cost) > have;
  const os = images.data?.find((i) => i.value === osId);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schemas.deployServer), defaultValues: { hostname: "" } });

  // The API refuses any order, a customer's too, while the owner's B2B wallet is short of the cost.
  const isReady = Boolean(plan && price !== null && images.data?.length) && !short;
  useEffect(() => {
    onReady(isReady);
  }, [isReady, onReady]);

  const order = useAppMutation({
    mutationFn: (body: DeployForCustomerInput) =>
      customer ? serverApi.deployForCustomer(customer.id, body) : serverApi.deployOwn(body),
    silent: true,
    onSuccess: (server) => {
      if (!own && server.status === "unpaid") {
        toast.warning(`${server.hostname} is saved but not paid. The customer was emailed to add funds.`);
      } else {
        toast.success(`${server.hostname} is being set up.`);
      }
      onClose();
      router.push(`/services/${server.id}`);
    },
    onError: (e) => {
      const message = applyApiErrors(e, setError, ["hostname"]);
      const unsure = !(e instanceof ApiError) || e.status >= 500;
      setFormError(
        message && unsure
          ? `${message} Check ${own ? "your" : "the customer's"} services before trying again, so ${own ? "you are" : "they are"} not charged twice.`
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
        ...(customer
          ? [
              qc.invalidateQueries({ queryKey: qk.customer(customer.id) }),
              qc.invalidateQueries({ queryKey: qk.customers }),
            ]
          : []),
        qc.invalidateQueries({ queryKey: qk.customerServers }),
        qc.invalidateQueries({ queryKey: qk.wallet("provider") }),
      ]);
    },
  });

  const submit = handleSubmit((values) => {
    if (!plan || !os || price === null || order.isPending) return;
    setFormError(null);
    onBusy(true);
    order.mutate({
      package_id: plan.id,
      cycle,
      hostname: values.hostname.trim().toLowerCase(),
      os_image: os.value,
      // Left out, the customer's account setting applies; an owner's order always says.
      ...(autoRenew === accountDefault && !own ? {} : { auto_renew: autoRenew }),
    });
  });

  if (catalog.isPending || images.isPending) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading">
        <FormSkeleton fields={2} />
        <CardGridSkeleton count={4} className="grid-cols-2 sm:grid-cols-4 xl:grid-cols-4" />
      </div>
    );
  }
  if (catalog.isError) return <ErrorState error={catalog.error} onRetry={() => catalog.refetch()} />;
  if (images.isError) return <ErrorState error={images.error} onRetry={() => images.refetch()} />;
  if (!plans.length) {
    return (
      <p
        role="status"
        className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground"
      >
        You have no plan on sale to order from.{" "}
        <Link href="/packages" className="font-semibold text-primary underline" onClick={onClose}>
          Enable a package
        </Link>
      </p>
    );
  }

  return (
    <form
      id={formId}
      onSubmit={(e) => {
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

      <section className="space-y-3">
        <h3 className="text-sm font-semibold">1. Choose a plan</h3>
        <Chips
          label="Billing cycle"
          value={cycle}
          onChange={setCyclePicked}
          options={CYCLES.map((c) => ({ value: c, label: CYCLE_LABEL[c] }))}
        />
        <div role="radiogroup" aria-label="Plan" className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {plans.map((item) => {
            const value = item.price[cycle];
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
                  {item.item.vcpu} vCPU · {item.item.memory_gb} GB RAM · {item.item.storage_gb} GB NVMe
                </span>
                <span className="block text-xs text-muted-foreground">
                  {PROCESSOR_LABEL[item.item.processor]} · {REGION_LABEL[item.item.region]}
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
        {missing.plan && (
          <p role="alert" className="text-xs text-destructive">
            {missing.plan}
          </p>
        )}
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold">2. Choose an operating system</h3>
        <OsPicker
          images={images.data ?? []}
          value={osId}
          error={missing.os}
          onChange={(value) => {
            setOsId(value);
            setMissing((m) => ({ ...m, os: undefined }));
          }}
        />
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold">3. Name it</h3>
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
      </section>

      <section aria-label="Order summary" className="space-y-2 rounded-xl border bg-muted/40 p-4 text-sm">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-muted-foreground">
            {plan?.name ?? "Plan"} · {CYCLE_LABEL[cycle]}
            {os ? ` · ${os.family}` : ""}
          </span>
          <span className="text-xl font-semibold tabular-nums">
            {price === null ? "—" : formatMoney(toMinor(price), currency)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-border pt-2">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Wallet className="size-3.5" aria-hidden />{" "}
            {customer ? "Charged to the customer's wallet" : "Charged to your MetroVPS wallet"}
          </span>
          <span className="tabular-nums">
            {customer
              ? formatMoney(toMinor(customer.balance), currency)
              : have === null
                ? "—"
                : formatMoney(have, currency)}
            <span className="text-xs text-muted-foreground"> available</span>
          </span>
        </div>
        {customer && price !== null && toMinor(customer.balance) < toMinor(price) && (
          <p className="rounded-lg bg-warning/10 px-3 py-2 text-xs text-foreground">
            {autoRenew
              ? "Their balance is short, so the order is saved as unpaid and they are emailed to add funds. It starts by itself once a deposit covers it."
              : "Their balance is short, so the order is saved as unpaid and they are emailed to add funds. With auto-renew off, they then pay it with Pay now."}
          </p>
        )}
        {!own && (
          <div className="flex items-center justify-between gap-3 border-t border-border pt-2">
            <span className="text-muted-foreground">Your cost (MetroVPS)</span>
            <span className="tabular-nums">{cost === null ? "—" : formatMoney(toMinor(cost), currency)}</span>
          </div>
        )}
        {!own && price !== null && cost !== null && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">Your margin</span>
            <span
              className={cn(
                "font-semibold tabular-nums",
                toMinor(price) < toMinor(cost) ? "text-destructive" : "text-success",
              )}
            >
              {formatMoney(toMinor(price) - toMinor(cost), currency, { signed: true })}
            </span>
          </div>
        )}
        {balance.isError && (
          <p role="alert" className="text-xs text-destructive">
            We couldn&apos;t read your wallet.{" "}
            <button type="button" className="underline" onClick={() => balance.refetch()}>
              Try again
            </button>
          </p>
        )}
        {short && have !== null && cost !== null && (
          <p
            role="alert"
            className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-destructive/10 px-3 py-2 text-destructive"
          >
            <TriangleAlert className="size-4 shrink-0" aria-hidden />
            <span>Your MetroVPS wallet is {formatMoney(toMinor(cost) - have, currency)} short for this plan.</span>
            <Link href="/wallet" className="font-semibold underline" onClick={onClose}>
              Add funds
            </Link>
          </p>
        )}
        <div className="flex items-start justify-between gap-4 border-t border-border pt-3">
          <label htmlFor={autoRenewId} className="min-w-0 text-xs text-muted-foreground">
            <span className="block text-sm font-medium text-foreground">Auto-renew</span>
            {autoRenew
              ? `Renews from ${own ? "your wallet" : "the customer's wallet"} every ${CYCLE_UNIT[cycle]}.`
              : "Suspended at its due date, without a charge."}
            {!own && autoRenew === accountDefault && " Same as the customer's account setting."}
          </label>
          <Switch id={autoRenewId} checked={autoRenew} onCheckedChange={setAutoRenew} />
        </div>
      </section>
    </form>
  );
}
