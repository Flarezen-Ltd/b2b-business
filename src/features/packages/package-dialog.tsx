"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { TriangleAlert } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FormError, TextField } from "@/components/ui/fields";
import { useAppMutation } from "@/hooks/use-app-mutation";
import { packageApi } from "@/lib/api/endpoints";
import { applyApiErrors } from "@/lib/api/form-errors";
import { qk } from "@/lib/api/keys";
import { cn } from "@/lib/utils/cn";
import { formatPrice, toFine } from "@/lib/utils/money";
import { CYCLES, schemas } from "@/lib/validation";
import type { CatalogPackage, CyclePrices } from "@/types/api";
import { CYCLE_LABEL, type Cycle } from "./parts";

const MARKUPS = [10, 25, 50];

/** `123456` (ten-thousandths) → `"12.35"`, rounded up so a markup never falls short. */
const toInput = (units: number) => (Math.ceil(units / 100) / 100).toFixed(2);

interface Props {
  item: CatalogPackage;
  onClose: () => void;
}

export function PackageDialog({ open, item, onClose }: Omit<Props, "item"> & { open: boolean; item?: CatalogPackage }) {
  const [busy, setBusy] = useState(false);
  const selling = item?.mine?.is_enabled;
  return (
    <Dialog
      open={open}
      // Closing while saving would hide whether it worked.
      onClose={() => !busy && onClose()}
      title={selling ? "Edit package" : "Sell this package"}
      description={item && `${item.name} · ${item.vcpu} vCPU · ${item.memory_gb} GB RAM · ${item.storage_gb} GB`}
    >
      {item && <PackageForm item={item} onClose={onClose} onBusy={setBusy} />}
    </Dialog>
  );
}

function PackageForm({ item, onClose, onBusy }: Props & { onBusy: (busy: boolean) => void }) {
  const qc = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const { mine } = item;
  const selling = Boolean(mine?.is_enabled);
  /** A cycle MetroVPS doesn't sell can't be sold on. */
  const available = (cycle: Cycle) => item[`price_${cycle}`] !== null;
  const starting = (cycle: Cycle) => (mine ? mine[`price_${cycle}`] : item[`price_${cycle}`]);

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schemas.packageSettings),
    defaultValues: {
      name: mine?.name ?? "",
      offer_hourly: available("hourly") && starting("hourly") !== null,
      offer_monthly: available("monthly") && starting("monthly") !== null,
      offer_yearly: available("yearly") && starting("yearly") !== null,
      price_hourly: starting("hourly") ?? item.price_hourly ?? "",
      price_monthly: starting("monthly") ?? item.price_monthly ?? "",
      price_yearly: starting("yearly") ?? item.price_yearly ?? "",
    },
  });
  const values = useWatch({ control });

  const save = useAppMutation({
    mutationFn: (changes: { name?: string } & Partial<CyclePrices>) =>
      selling
        ? packageApi.update(item.id, changes)
        : packageApi.enable({ ...changes, package_id: item.id, name: changes.name! }),
    silent: true,
    onSuccess: (saved) => {
      toast.success(selling ? "Package updated." : `${saved.name} is now on sale.`);
      onClose();
    },
    onError: (e) =>
      setFormError(applyApiErrors(e, setError, ["name", "price_hourly", "price_monthly", "price_yearly"])),
    onSettled: () => {
      onBusy(false);
      return qc.invalidateQueries({ queryKey: qk.catalog });
    },
  });

  const submit = handleSubmit((v) => {
    const changes: { name?: string } & Partial<CyclePrices> = {};
    // An update sends only what changed; enabling sends everything.
    if (!selling || v.name !== mine!.name) changes.name = v.name;
    for (const cycle of CYCLES) {
      if (!available(cycle)) continue;
      const key = `price_${cycle}` as const;
      const price = v[`offer_${cycle}`] ? v[key] : null;
      const same = selling && (price === null ? mine![key] === null : toFine(price) === toFine(mine![key]));
      if (!same) changes[key] = price;
    }
    if (selling && !Object.keys(changes).length) return onClose();
    setFormError(null);
    onBusy(true);
    save.mutate(changes);
  });

  const fill = (price: (cycle: Cycle) => string | null) => {
    for (const cycle of CYCLES) {
      const next = price(cycle);
      if (next !== null && available(cycle)) {
        setValue(`price_${cycle}`, next, { shouldValidate: true, shouldDirty: true });
      }
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <FormError message={formError} />
      <TextField
        label="Name your customers see"
        placeholder="e.g. Pro 4"
        maxLength={100}
        autoComplete="off"
        required
        error={errors.name?.message}
        hint={`"${item.name}" is the catalog name. Customers never see it.`}
        {...register("name")}
      />

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted">Quick prices:</span>
        {MARKUPS.map((percent) => (
          <Button
            key={percent}
            variant="secondary"
            size="sm"
            onClick={() =>
              fill((cycle) =>
                item.cost[cycle] === null ? null : toInput((toFine(item.cost[cycle]) * (100 + percent)) / 100),
              )
            }
          >
            Cost +{percent}%
          </Button>
        ))}
        <Button variant="secondary" size="sm" onClick={() => fill((cycle) => item[`price_${cycle}`])}>
          List price
        </Button>
      </div>

      <div className="space-y-3">
        {CYCLES.map((cycle) => {
          const offered = Boolean(values[`offer_${cycle}`]);
          const cost = item.cost[cycle];
          const typed = (values[`price_${cycle}`] ?? "").replace(/[,\s]/g, "");
          const margin = cost !== null && /^\d+(\.\d+)?$/.test(typed) ? toFine(typed) - toFine(cost) : null;
          return (
            <fieldset
              key={cycle}
              className={cn(
                "rounded-xl border border-line p-3 transition-colors",
                offered ? "bg-surface-2/30" : "opacity-70",
              )}
            >
              <legend className="sr-only">{CYCLE_LABEL[cycle]} price</legend>
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span className="flex items-center gap-2.5 text-sm font-semibold">
                  <input
                    type="checkbox"
                    className="size-4 accent-[var(--brand-2)]"
                    disabled={!available(cycle)}
                    {...register(`offer_${cycle}`)}
                  />
                  {CYCLE_LABEL[cycle]}
                </span>
                <span className="text-xs text-muted">
                  {!available(cycle)
                    ? "Not available for this package"
                    : `Your cost ${cost === null ? "—" : formatPrice(toFine(cost))}`}
                </span>
              </label>
              {offered && (
                <div className="mt-2.5 animate-fade-up">
                  <TextField
                    aria-label={`Your ${CYCLE_LABEL[cycle].toLowerCase()} price in BDT`}
                    inputMode="decimal"
                    autoComplete="off"
                    className="h-10 tabular-nums"
                    error={errors[`price_${cycle}`]?.message}
                    {...register(`price_${cycle}`)}
                  />
                  {margin !== null && (
                    <p
                      className={cn(
                        "mt-1.5 flex items-center gap-1.5 text-xs font-medium",
                        margin < 0 ? "text-danger" : "text-success",
                      )}
                    >
                      {margin < 0 && <TriangleAlert className="size-3.5" />}
                      {margin < 0 ? "You would sell at a loss: " : "Margin "}
                      {formatPrice(margin, { signed: true })}
                    </p>
                  )}
                </div>
              )}
            </fieldset>
          );
        })}
        {errors.offer_monthly && (
          <p role="alert" className="text-xs font-medium text-danger">
            {errors.offer_monthly.message}
          </p>
        )}
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose} disabled={save.isPending}>
          Cancel
        </Button>
        <Button type="submit" loading={save.isPending}>
          {selling ? "Save changes" : "Start selling"}
        </Button>
      </div>
    </form>
  );
}
