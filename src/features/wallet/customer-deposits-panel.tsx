"use client";

import { StickyToolbar } from "@/components/shared/sticky-toolbar";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Inbox, X } from "lucide-react";
import { useState } from "react";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chips } from "@/components/shared/chips";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/states";
import { useAppMutation } from "@/hooks/use-app-mutation";
import { walletApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/api/keys";
import { formatDate } from "@/lib/utils/format";
import { formatMoney, toMinor } from "@/lib/utils/money";
import type { CustomerDeposit } from "@/types/api";
import { DepositBadge, statusOptions, type StatusFilter } from "./parts";

const PAGE = 15;
type Decision = "approve" | "reject";

/** Payments reported by the reseller's customers, waiting to be checked. */
export function CustomerDepositsPanel({ items }: { items: CustomerDeposit[] }) {
  const qc = useQueryClient();
  // Open on the work to be done, if there is any.
  const [status, setStatus] = useState<StatusFilter>(() =>
    items.some((d) => d.status === "pending") ? "pending" : "all",
  );
  const [limit, setLimit] = useState(PAGE);
  // Kept after closing so the dialog's text doesn't change while it goes away.
  const [target, setTarget] = useState<{ deposit: CustomerDeposit; decision: Decision } | null>(null);
  const [confirming, setConfirming] = useState(false);

  const decide = useAppMutation({
    mutationFn: ({ id, decision }: { id: number; decision: Decision }) => walletApi.decide(id, decision),
    successMessage: (_, { decision }) => (decision === "approve" ? "Deposit approved." : "Deposit rejected."),
    // Refetch after failures too: the usual one is that it has already been decided.
    onSettled: () => {
      setConfirming(false);
      return qc.invalidateQueries({ queryKey: qk.wallet("provider") });
    },
  });

  const ask = (deposit: CustomerDeposit, decision: Decision) => {
    setTarget({ deposit, decision });
    setConfirming(true);
  };

  const matches = items.filter((d) => status === "all" || d.status === status);
  const approving = target?.decision === "approve";
  const money = target ? formatMoney(toMinor(target.deposit.amount), target.deposit.currency) : "";

  return (
    <Card className="scroll-mt-14 gap-0 overflow-clip py-0">
      <StickyToolbar className="rounded-t-xl p-4">
        <Chips
          label="Filter by status"
          value={status}
          onChange={(value) => {
            setStatus(value);
            setLimit(PAGE);
          }}
          options={statusOptions(items)}
        />
      </StickyToolbar>
      {!matches.length ? (
        <EmptyState
          icon={status === "pending" ? Check : Inbox}
          title={status === "pending" ? "All caught up" : "No customer deposits"}
          description={
            status === "pending"
              ? "There is nothing waiting for your approval."
              : "Deposits your customers make on your portal will appear here."
          }
        />
      ) : (
        <ul className="divide-y divide-border">
          {matches.slice(0, limit).map((d) => (
            <li
              key={d.id}
              className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-muted/40 md:flex-row md:items-center"
            >
              <div className="flex min-w-0 flex-1 gap-3">
                <UserAvatar src={null} name={d.customer.full_name} className="size-10 text-xs" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{d.customer.full_name}</p>
                  <p className="truncate text-xs text-muted-foreground">{d.customer.email}</p>
                  <p className="mt-1 break-all text-xs text-muted-foreground">
                    Reference: <span className="font-medium text-foreground">{d.gateway_ref || "—"}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">{formatDate(d.created_at)}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4 md:justify-end">
                <p className="text-lg font-semibold tabular-nums">{formatMoney(toMinor(d.amount), d.currency)}</p>
                {d.status === "pending" ? (
                  <div className="flex gap-2">
                    <Button
                      variant="destructive-soft"
                      size="sm"
                      onClick={() => ask(d, "reject")}
                      disabled={decide.isPending}
                      aria-label={`Reject deposit from ${d.customer.full_name}`}
                    >
                      <X className="size-3.5" /> Reject
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => ask(d, "approve")}
                      disabled={decide.isPending}
                      aria-label={`Approve deposit from ${d.customer.full_name}`}
                    >
                      <Check className="size-3.5" /> Approve
                    </Button>
                  </div>
                ) : (
                  <DepositBadge status={d.status} />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {matches.length > limit && (
        <div className="border-t border-border p-3 text-center">
          <Button variant="outline" size="sm" onClick={() => setLimit((n) => n + PAGE)}>
            Show more
          </Button>
        </div>
      )}

      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => target && decide.mutate({ id: target.deposit.id, decision: target.decision })}
        loading={decide.isPending}
        danger={!approving}
        title={approving ? "Approve this deposit?" : "Reject this deposit?"}
        confirmLabel={approving ? "Approve deposit" : "Reject deposit"}
        description={
          !target
            ? ""
            : approving
              ? `Only approve once you have received ${money} from ${target.deposit.customer.full_name} (reference ${target.deposit.gateway_ref}). Their wallet is credited straight away and this can't be undone here.`
              : `${money} from ${target.deposit.customer.full_name} will be marked as rejected and nothing is added to their wallet. This can't be undone here.`
        }
      />
    </Card>
  );
}
