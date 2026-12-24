"use client";

import { StickyToolbar } from "@/components/shared/sticky-toolbar";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BadgeCheck,
  Mail,
  Phone,
  Search,
  Plus,
  Send,
  Server as ServerIcon,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { useId, useMemo, useState } from "react";
import { ButtonLink } from "@/components/shared/button-link";
import { FormError, TextareaField, TextField } from "@/components/shared/fields";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { Button } from "@/components/ui/button";
import { useAppMutation } from "@/hooks/use-app-mutation";
import { customerApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/api/keys";
import { CardSkeleton, PageSkeleton, StatGridSkeleton } from "@/components/shared/loading";
import { Stagger } from "@/components/shared/motion";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { ToneBadge } from "@/components/shared/status-badge";
import { Card, CardAction, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { CYCLE_UNIT } from "@/features/packages/parts";
import { OsIcon, ServerStatusBadge } from "@/features/servers/parts";
import { DepositsPanel } from "@/features/wallet/deposits-panel";
import { LedgerPanel } from "@/features/wallet/ledger-panel";
import { TransactionsPanel } from "@/features/wallet/transactions-panel";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { formatDate } from "@/lib/utils/format";
import { formatPrice, toFine } from "@/lib/utils/money";
import type { CompanyCustomer, CustomerStatus } from "@/types/api";
import { ActiveGate } from "./active-gate";
import { OrderServiceDialog } from "./order-service-dialog";
import { InvoicesCard } from "@/features/wallet/invoices-panel";
import { useCustomerInvoices } from "@/features/wallet/queries";
import { useCustomer, useCustomers } from "./queries";

function Verified({ at, label }: { at: string | null; label: string }) {
  return at ? (
    <ToneBadge tone="success">
      <BadgeCheck className="size-3" aria-hidden /> {label} verified
    </ToneBadge>
  ) : (
    <ToneBadge tone="neutral">{label} not verified</ToneBadge>
  );
}

function List() {
  const customers = useCustomers();
  const [search, setSearch] = useState("");
  const items = useMemo(() => customers.data ?? [], [customers.data]);

  if (customers.isPending) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Loading customers">
        <StatGridSkeleton count={3} className="grid-cols-2 gap-3 sm:gap-4" />
        <CardSkeleton rows={5} />
      </div>
    );
  }
  if (!customers.data) {
    return (
      <Card>
        <ErrorState error={customers.error} onRetry={() => customers.refetch()} />
      </Card>
    );
  }
  if (!items.length) {
    return (
      <Card>
        <EmptyState
          icon={Users}
          title="No customers yet"
          description="People who sign up on your portal show up here, with their balance and servers."
        />
      </Card>
    );
  }

  const query = search.trim().toLowerCase();
  const visible = items.filter(
    (c) => !query || `${c.full_name} ${c.email} ${c.phone ?? ""}`.toLowerCase().includes(query),
  );
  const held = items.reduce((sum, c) => sum + toFine(c.balance), 0);

  return (
    <div className="space-y-5">
      <Stagger className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
        <StatCard icon={Users} label="Customers" value={String(items.length)} hint="Signed up on your portal" />
        <StatCard
          icon={ServerIcon}
          label="With servers"
          value={String(items.filter((c) => c.vm_count > 0).length)}
          hint="At least one server"
          tone="success"
        />
        <StatCard icon={Wallet} label="Wallet balances" value={formatPrice(held)} hint="Held for your customers" />
      </Stagger>

      <Card className="scroll-mt-16 gap-0 overflow-clip py-0">
        <StickyToolbar className="rounded-t-xl p-4">
          <div className="relative lg:w-72">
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
            />
          </div>
        </StickyToolbar>
        {visible.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <caption className="sr-only">Your customers, newest first</caption>
              <thead className="text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Customer
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Phone
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Servers
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Balance
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Joined
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((c) => (
                  <Row key={c.id} customer={c} />
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={Search} title="Nothing matches" description="Try another search." />
        )}
      </Card>
    </div>
  );
}

function Row({ customer: c }: { customer: CompanyCustomer }) {
  return (
    <tr className="relative border-t border-border transition-colors hover:bg-muted/40">
      <td className="px-4 py-3.5">
        <Link
          href={`/customers/${c.id}`}
          className="font-medium leading-tight transition-colors after:absolute after:inset-0 hover:text-primary"
        >
          {c.full_name || c.email}
        </Link>
        <p className="break-all text-xs text-muted-foreground">{c.email}</p>
        {c.status !== "active" && (
          <div className="mt-1.5">
            <CustomerStatusBadge status={c.status} />
          </div>
        )}
        {c.invite_pending && (
          <div className="relative z-10 mt-1.5 flex flex-wrap items-center gap-2">
            <ToneBadge tone="warning">Invite pending</ToneBadge>
            <ResendInvite id={c.id} />
          </div>
        )}
      </td>
      <td className="px-4 py-3.5 font-mono text-xs">{c.phone ?? <span className="text-muted-foreground">—</span>}</td>
      <td className="px-4 py-3.5 text-right tabular-nums">{c.vm_count}</td>
      <td className="px-4 py-3.5 text-right font-semibold tabular-nums">{formatPrice(toFine(c.balance))}</td>
      <td className="px-4 py-3.5 text-right text-xs text-muted-foreground">{formatDate(c.created_at, false)}</td>
    </tr>
  );
}

const EMPTY = { full_name: "", email: "", phone: "", billing_address: "" };

function AddCustomer() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [invited, setInvited] = useState<CompanyCustomer | null>(null);
  const create = useAppMutation({
    mutationFn: customerApi.create,
    silent: true,
    onSuccess: (customer) => {
      setInvited(customer);
      void qc.invalidateQueries({ queryKey: qk.customers });
    },
  });
  const close = () => {
    if (create.isPending) return;
    setOpen(false);
    setForm(EMPTY);
    setInvited(null);
    create.reset();
  };
  const field = (name: keyof typeof EMPTY) => ({
    value: form[name],
    error: create.error instanceof ApiError ? create.error.fieldErrors[name] : undefined,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [name]: e.target.value })),
  });
  // An error on something the form has no input for still has to be shown.
  const shownOnField =
    create.error instanceof ApiError && Object.keys(create.error.fieldErrors).some((k) => k in EMPTY);

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <UserPlus className="size-4" /> Add customer
      </Button>
      <ModalDialog
        open={open}
        onClose={close}
        title={invited ? "Invitation sent" : "Add a customer"}
        description={
          invited
            ? "They can now choose their own password."
            : "We email and text them a link to choose their own password."
        }
        footer={
          invited ? (
            <Button onClick={close}>Done</Button>
          ) : (
            <>
              <Button variant="ghost" onClick={close} disabled={create.isPending}>
                Cancel
              </Button>
              <Button type="submit" form="add-customer" loading={create.isPending}>
                Send invitation
              </Button>
            </>
          )
        }
      >
        {invited ? (
          <p className="flex items-start gap-2.5 rounded-xl border border-border bg-muted/40 px-3.5 py-3 text-sm">
            <Send className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <span>
              The link was sent to <span className="font-medium break-all">{invited.email}</span> and{" "}
              <span className="font-medium">{invited.phone}</span>. It works once and expires after 3 days; you can send
              a new one from the customer list. They confirm their phone by SMS when they first sign in.
            </span>
          </p>
        ) : (
          <form
            id="add-customer"
            noValidate
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!create.isPending) create.mutate(form);
            }}
          >
            <FormError message={create.isError && !shownOnField ? errorMessage(create.error) : null} />
            <TextField label="Full name" autoComplete="off" maxLength={150} required {...field("full_name")} />
            <TextField label="Email" type="email" autoComplete="off" required {...field("email")} />
            <TextField
              label="Phone"
              type="tel"
              autoComplete="off"
              placeholder="01712345678"
              hint="Their sign-in identity. They confirm it by SMS."
              required
              {...field("phone")}
            />
            <TextareaField
              label="Billing address"
              autoComplete="off"
              rows={2}
              maxLength={500}
              hint="Optional. Printed on their invoices; they can change it later."
              {...field("billing_address")}
            />
          </form>
        )}
      </ModalDialog>
    </>
  );
}

function CustomerStatusBadge({ status }: { status: CustomerStatus }) {
  return (
    <ToneBadge tone={status === "closed" ? "neutral" : "danger"}>
      {status === "closed" ? "Closed" : "Suspended"}
    </ToneBadge>
  );
}

type Change = "suspend" | "close" | "reactivate" | "delete-invite";

const CHANGE: Record<Change, { label: string; title: string; description: string; done: string; danger: boolean }> = {
  suspend: {
    label: "Suspend",
    title: "Suspend this customer?",
    description: "They can no longer sign in and their services are turned off. You can reactivate them later.",
    done: "Customer suspended.",
    danger: true,
  },
  close: {
    label: "Close account",
    title: "Close this account?",
    description:
      "They can no longer sign in and their services are cancelled for good. It is refused while they have a balance or a pending deposit. Records are kept.",
    done: "Account closed.",
    danger: true,
  },
  reactivate: {
    label: "Reactivate",
    title: "Reactivate this customer?",
    description: "They can sign in again. Services that were cancelled do not come back.",
    done: "Customer reactivated.",
    danger: false,
  },
  "delete-invite": {
    label: "Delete invitation",
    title: "Delete this invitation?",
    description: "The link stops working and their email and phone can be used again.",
    done: "Invitation deleted.",
    danger: true,
  },
};

/** Suspend, close, reactivate or drop a pending invitation, each after a confirmation. */
function CustomerActions({ customer: c }: { customer: CompanyCustomer }) {
  const qc = useQueryClient();
  const router = useRouter();
  const [asking, setAsking] = useState<Change | null>(null);
  const change = useAppMutation({
    mutationFn: (action: Change) =>
      action === "suspend"
        ? customerApi.suspend(c.id)
        : action === "close"
          ? customerApi.close(c.id)
          : action === "reactivate"
            ? customerApi.reactivate(c.id)
            : customerApi.deleteInvite(c.id),
    successMessage: (_, action) => CHANGE[action].done,
    onSuccess: (_, action) => {
      setAsking(null);
      if (action === "delete-invite") {
        qc.removeQueries({ queryKey: qk.customer(c.id) });
        router.push("/customers");
      }
    },
    onSettled: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: qk.customers }),
        qc.invalidateQueries({ queryKey: qk.customerServers }),
      ]),
    onError: () => setAsking(null),
  });
  const actions: Change[] = c.invite_pending
    ? ["delete-invite"]
    : c.status === "active"
      ? ["suspend", "close"]
      : c.status === "suspended"
        ? ["reactivate", "close"]
        : ["reactivate"];
  const text = asking ? CHANGE[asking] : null;

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
      {c.invite_pending && <ResendInvite id={c.id} />}
      {actions.map((action) => (
        <Button
          key={action}
          size="sm"
          variant={action === "reactivate" ? "outline" : "destructive-soft"}
          onClick={() => setAsking(action)}
        >
          {CHANGE[action].label}
        </Button>
      ))}
      <ConfirmDialog
        open={asking !== null}
        onClose={() => setAsking(null)}
        onConfirm={() => asking && change.mutate(asking)}
        title={text?.title ?? ""}
        description={text?.description ?? ""}
        confirmLabel={text?.label}
        danger={text?.danger}
        loading={change.isPending}
      />
    </div>
  );
}

/** Renewal on or off for all of the customer's services, and the default for their new orders. */
function CustomerAutoRenew({ customer: c }: { customer: CompanyCustomer }) {
  const qc = useQueryClient();
  const id = useId();
  const toggle = useAppMutation({
    mutationFn: (next: boolean) => customerApi.setAutoRenew(c.id, next),
    onSuccess: (data) =>
      toast.success(
        data.auto_renew ? "Auto-renewal is on for this customer." : "Auto-renewal is off for this customer.",
      ),
    onSettled: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: qk.customer(c.id) }),
        qc.invalidateQueries({ queryKey: qk.customers }),
        qc.invalidateQueries({ queryKey: qk.customerServers }),
        qc.invalidateQueries({ queryKey: qk.servers }),
      ]),
  });
  const on = toggle.isPending ? toggle.variables : (c.auto_renew ?? true);
  return (
    <div className="mt-4 flex items-start justify-between gap-4 border-t border-border pt-4">
      <label htmlFor={id} className="min-w-0 text-sm">
        <span className="block font-medium">Auto-renew</span>
        <span className="block text-xs text-muted-foreground">
          {on
            ? "Their services renew from their wallet, and new orders start with it on."
            : "Their services are suspended at the due date without a charge, and new orders start with it off."}{" "}
          Each service can still be changed on its own page.
        </span>
      </label>
      <Switch id={id} checked={on} disabled={toggle.isPending} onCheckedChange={(next) => toggle.mutate(next)} />
    </div>
  );
}

/** Sends a new invitation to a customer who has not chosen a password yet. */
function ResendInvite({ id, className }: { id: number; className?: string }) {
  const resend = useAppMutation({
    mutationFn: () => customerApi.resendInvite(id),
    successMessage: "A new invitation was sent.",
  });
  return (
    <Button
      variant="outline"
      size="sm"
      loading={resend.isPending}
      onClick={(e) => {
        e.stopPropagation();
        resend.mutate();
      }}
      className={className}
    >
      {!resend.isPending && <Send className="size-3.5" />} Resend invite
    </Button>
  );
}

export function CustomersView() {
  return (
    <ActiveGate
      title="Customers"
      description="Everyone on your portal, their wallet and their servers."
      actions={<AddCustomer />}
    >
      <List />
    </ActiveGate>
  );
}

export function CustomerDetail() {
  const params = useParams<{ id: string }>();
  const id = /^\d{1,18}$/.test(params.id ?? "") ? Number(params.id) : 0;
  const query = useCustomer(id);
  const invoices = useCustomerInvoices({ customer: id }, id > 0);
  const [ordering, setOrdering] = useState(false);

  const back = (
    <Link
      href="/customers"
      className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="size-4" /> All customers
    </Link>
  );

  if (!id || (query.error instanceof ApiError && query.error.status === 404)) {
    return (
      <>
        {back}
        <Card>
          <EmptyState
            icon={Users}
            title="Customer not found"
            description="They may not be a customer of your portal."
            action={<ButtonLink href="/customers">Go to customers</ButtonLink>}
          />
        </Card>
      </>
    );
  }
  if (query.isPending) return <PageSkeleton />;
  if (!query.data) {
    return (
      <>
        {back}
        <Card>
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        </Card>
      </>
    );
  }

  const c = query.data;
  return (
    <>
      {back}
      <section className="mb-5 rounded-xl border bg-card p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="break-all text-2xl font-semibold tracking-tight sm:text-3xl">{c.full_name || c.email}</h1>
          {c.status !== "active" && <CustomerStatusBadge status={c.status} />}
          {c.invite_pending && <ToneBadge tone="warning">Invite pending</ToneBadge>}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
          <a
            href={`mailto:${c.email}`}
            className="inline-flex min-w-0 items-center gap-1.5 break-all hover:text-primary"
          >
            <Mail className="size-4 shrink-0" aria-hidden /> {c.email}
          </a>
          {c.phone && (
            <span className="inline-flex items-center gap-1.5 font-mono">
              <Phone className="size-4" aria-hidden /> {c.phone}
            </span>
          )}
          <span>Joined {formatDate(c.created_at, false)}</span>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Verified at={c.phone_verified_at} label="Phone" />
          <Verified at={c.email_verified_at} label="Email" />
        </div>
        {c.status !== "closed" && <CustomerAutoRenew customer={c} />}
        <CustomerActions customer={c} />
      </section>

      <Stagger className="mb-5 grid grid-cols-2 gap-3 sm:gap-4">
        <StatCard icon={Wallet} label="Wallet balance" value={formatPrice(toFine(c.balance))} hint="Pays renewals" />
        <StatCard icon={ServerIcon} label="Servers" value={String(c.vm_count)} hint="Ordered on your portal" />
      </Stagger>

      <div className="space-y-5">
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle>Servers</CardTitle>
            <CardDescription>Open one to control it.</CardDescription>
            {c.status === "active" && (
              <CardAction>
                <Button size="sm" onClick={() => setOrdering(true)}>
                  <Plus className="size-4" /> Order a service
                </Button>
              </CardAction>
            )}
          </CardHeader>
          {c.vms.length ? (
            <ul className="divide-y divide-border border-t border-border">
              {c.vms.map((vm) => (
                <li key={vm.id} className="relative flex flex-wrap items-center gap-3 px-6 py-3.5 hover:bg-muted/40">
                  <OsIcon src={vm.os_icon} label={vm.os_label} className="size-10" />
                  <div className="min-w-40 flex-1">
                    <Link
                      href={`/services/${vm.id}`}
                      className="break-all font-medium leading-tight transition-colors after:absolute after:inset-0 hover:text-primary"
                    >
                      {vm.hostname}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">
                      {vm.name} · {vm.ip_address ?? "No IP yet"}
                    </p>
                  </div>
                  <ServerStatusBadge status={vm.status} />
                  <span className="w-28 text-right text-sm font-semibold tabular-nums">
                    {formatPrice(toFine(vm.price))}
                    <span className="text-xs font-normal text-muted-foreground"> /{CYCLE_UNIT[vm.cycle]}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <CardContent>
              <p className="rounded-xl border border-dashed border-border px-4 py-5 text-center text-sm text-muted-foreground">
                No servers yet.
              </p>
            </CardContent>
          )}
        </Card>

        {ordering && <OrderServiceDialog customer={c} open onClose={() => setOrdering(false)} />}

        <InvoicesCard
          query={invoices}
          items={invoices.data}
          role="provider"
          description="Everything you billed this customer. Print or save any as PDF."
        />

        <section>
          <h2 className="mb-3 text-base font-semibold">Deposits</h2>
          <DepositsPanel items={c.deposits} role="provider" />
        </section>

        <section>
          <h2 className="mb-3 text-base font-semibold">Transactions</h2>
          <TransactionsPanel items={c.transactions} currency="BDT" role="provider" />
        </section>

        <section>
          <h2 className="mb-3 text-base font-semibold">Payment ledger</h2>
          <LedgerPanel customerId={c.id} />
        </section>
      </div>
    </>
  );
}
