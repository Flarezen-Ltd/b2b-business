"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Clock3 } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/shared/copy-button";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { FormError, TextField } from "@/components/shared/fields";
import { useAppMutation } from "@/hooks/use-app-mutation";
import { walletApi } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { applyApiErrors } from "@/lib/api/form-errors";
import { qk } from "@/lib/api/keys";
import type { Role } from "@/lib/auth/roles";
import { cn } from "@/lib/utils/cn";
import { formatMoney, newTranId, toMinor } from "@/lib/utils/money";
import { schemas } from "@/lib/validation";
import type { Deposit, DepositInput, WalletBalance } from "@/types/api";

const QUICK = [500, 1000, 5000, 10000];

interface Props {
  role: Role;
  balance: WalletBalance | undefined;
  /** Who checks the payment and approves the deposit. */
  approver: string;
  onClose: () => void;
}

export function DepositDialog({ open, ...props }: Props & { open: boolean }) {
  const [busy, setBusy] = useState(false);
  // Closing while the request is in flight would hide whether it worked.
  const close = () => {
    if (!busy) props.onClose();
  };
  return (
    <ModalDialog
      open={open}
      onClose={close}
      title="Add funds"
      description="Tell us about the payment you made."
      size="sm"
    >
      <DepositForm {...props} onClose={close} onBusy={setBusy} />
    </ModalDialog>
  );
}

function DepositForm({ role, balance, approver, onClose, onBusy }: Props & { onBusy: (busy: boolean) => void }) {
  const qc = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState<Deposit | null>(null);
  // Sending the same payment again (say after a timeout) reuses the id, so it can't count twice.
  const [tranIds] = useState(() => new Map<string, string>());
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schemas.deposit),
    defaultValues: { amount: "", gateway_ref: "" },
  });
  const typed = useWatch({ control, name: "amount" });
  const amount = toMinor(typed.replace(/[,\s]/g, ""));
  const currency = balance?.currency ?? "BDT";

  const deposit = useAppMutation({
    mutationFn: (body: DepositInput) => walletApi.deposit(role, body),
    silent: true,
    onSuccess: setDone,
    onError: (e) => {
      if (e instanceof ApiError && e.fieldErrors.tran_id) {
        setFormError("This payment was already submitted. Check your deposit history.");
        return;
      }
      const message = applyApiErrors(e, setError, ["amount", "gateway_ref"]);
      const unsure = !(e instanceof ApiError) || e.status >= 500;
      setFormError(message && unsure ? `${message} Check your deposit history before trying again.` : message);
    },
    onSettled: () => {
      onBusy(false);
      return qc.invalidateQueries({ queryKey: qk.wallet(role) });
    },
  });

  const submit = handleSubmit((values) => {
    const key = JSON.stringify([toMinor(values.amount), values.gateway_ref]);
    const tranId = tranIds.get(key) ?? newTranId();
    tranIds.set(key, tranId);
    setFormError(null);
    onBusy(true);
    deposit.mutate({ ...values, tran_id: tranId });
  });

  if (done) {
    return (
      <div className="text-center" role="status">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-success/10 text-success">
          <Check className="size-8" />
        </span>
        <h3 className="mt-4 text-xl font-semibold">Deposit submitted</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {formatMoney(toMinor(done.amount), done.currency)} will be added to your wallet once {approver} approves it.
        </p>
        <dl className="mt-4 space-y-2 rounded-xl border bg-muted/40 p-3 text-left text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Status</dt>
            <dd className="flex items-center gap-1.5 font-medium text-warning">
              <Clock3 className="size-3.5" /> Pending approval
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="shrink-0 text-muted-foreground">Transaction ID</dt>
            <dd className="flex min-w-0 items-center gap-1">
              <span className="truncate font-mono text-xs">{done.tran_id}</span>
              <CopyButton value={done.tran_id} label="transaction ID" />
            </dd>
          </div>
        </dl>
        <Button className="mt-5 w-full" onClick={onClose}>
          Done
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormError message={formError} />
      <div className="space-y-2">
        <TextField
          label={`Amount (${currency})`}
          inputMode="decimal"
          placeholder="0.00"
          autoComplete="off"
          required
          className="h-14 text-2xl font-semibold tabular-nums"
          error={errors.amount?.message}
          hint="Between 10 and 5,00,000."
          {...register("amount")}
        />
        <div role="group" aria-label="Quick amounts" className="grid grid-cols-4 gap-2">
          {QUICK.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={amount === value * 100}
              onClick={() => setValue("amount", String(value), { shouldValidate: true, shouldDirty: true })}
              className={cn(
                "rounded-xl border py-2 text-xs font-semibold tabular-nums transition-all",
                amount === value * 100
                  ? "border-primary bg-primary/12 text-brand-ink"
                  : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground",
              )}
            >
              {value.toLocaleString("en-IN")}
            </button>
          ))}
        </div>
      </div>

      <TextField
        label="Payment reference"
        placeholder="e.g. bank or mobile banking TrxID"
        autoComplete="off"
        maxLength={100}
        required
        error={errors.gateway_ref?.message}
        hint={`${approver[0].toUpperCase()}${approver.slice(1)} uses this to find your payment.`}
        {...register("gateway_ref")}
      />

      {balance && amount > 0 && (
        <p className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-border px-3.5 py-2.5 text-sm">
          <span className="text-muted-foreground">Balance after approval</span>
          <span className="font-semibold tabular-nums">{formatMoney(toMinor(balance.balance) + amount, currency)}</span>
        </p>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <Button variant="ghost" onClick={onClose} disabled={deposit.isPending}>
          Cancel
        </Button>
        <Button type="submit" loading={deposit.isPending}>
          Submit deposit
        </Button>
      </div>
    </form>
  );
}
