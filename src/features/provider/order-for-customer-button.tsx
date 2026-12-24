"use client";

import { Rocket, Search, UserRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { TextField } from "@/components/shared/fields";
import { ListSkeleton } from "@/components/shared/loading";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { formatMoney, toMinor } from "@/lib/utils/money";
import type { CompanyCustomer } from "@/types/api";
import { OrderServiceDialog } from "./order-service-dialog";
import { useCustomers } from "./queries";

function CustomerPicker({ onPick, onClose }: { onPick: (customer: CompanyCustomer) => void; onClose: () => void }) {
  const customers = useCustomers();
  const [search, setSearch] = useState("");

  // An order needs a customer who can sign in and pay, the same as on their own page.
  const eligible = (customers.data ?? []).filter((c) => c.status === "active");
  const query = search.trim().toLowerCase();
  const matches = eligible.filter(
    (c) => !query || `${c.full_name} ${c.email} ${c.phone ?? ""}`.toLowerCase().includes(query),
  );

  return (
    <ModalDialog
      open
      onClose={onClose}
      title="Order for a customer"
      description="Pick the customer this service is for. It is charged from their wallet."
      size="sm"
    >
      {customers.isPending ? (
        <ListSkeleton rows={4} />
      ) : customers.isError && !customers.data ? (
        <ErrorState error={customers.error} onRetry={() => customers.refetch()} />
      ) : !eligible.length ? (
        <EmptyState
          icon={UserRound}
          title="No active customers yet"
          description="Add a customer first. They get an invitation and can then be ordered for."
          action={
            <Button asChild onClick={onClose}>
              <Link href="/customers">Go to customers</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          <div className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <TextField
              type="search"
              aria-label="Search customers"
              placeholder="Name, email or phone"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 pl-9"
              autoFocus
            />
          </div>
          {matches.length ? (
            <ul className="max-h-80 divide-y divide-border overflow-y-auto rounded-xl border border-border">
              {matches.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => onPick(c)}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                      <UserRound className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{c.full_name || c.email}</span>
                      <span className="block truncate text-xs text-muted-foreground">{c.email}</span>
                    </span>
                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                      {formatMoney(toMinor(c.balance))}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p role="status" className="py-6 text-center text-sm text-muted-foreground">
              No customer matches that search.
            </p>
          )}
        </div>
      )}
    </ModalDialog>
  );
}

/** Orders a service for a customer chosen from the list, as the button on their own page does. */
export function OrderForCustomerButton() {
  const [picking, setPicking] = useState(false);
  const [customer, setCustomer] = useState<CompanyCustomer | null>(null);
  return (
    <>
      <Button onClick={() => setPicking(true)}>
        <Rocket className="size-4" />
        Order for a customer
      </Button>
      {picking && (
        <CustomerPicker
          onClose={() => setPicking(false)}
          onPick={(c) => {
            setPicking(false);
            setCustomer(c);
          }}
        />
      )}
      {customer && <OrderServiceDialog customer={customer} open onClose={() => setCustomer(null)} />}
    </>
  );
}
