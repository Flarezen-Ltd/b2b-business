"use client";

import { StickyToolbar } from "@/components/shared/sticky-toolbar";
import { FileText, Receipt, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Chips } from "@/components/shared/chips";
import { TextField } from "@/components/shared/fields";
import { ListSkeleton } from "@/components/shared/loading";
import { ToneBadge } from "@/components/shared/status-badge";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Role } from "@/lib/auth/roles";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";
import { formatMoney, toMinor } from "@/lib/utils/money";
import type { Invoice } from "@/types/api";
import { PrintInvoiceButton, InvoiceDialog } from "./invoice-dialog";

const PAGE = 15;

type Kind = "all" | "invoices" | "receipts" | "void";

const SUMMARY = ["vCPU", "Memory", "Storage", "Location", "IP address"];

const specSummary = (invoice: Invoice) =>
  SUMMARY.flatMap((label) => {
    const value = invoice.server?.specs.find((s) => s.label === label)?.value;
    return value && value !== "Assigned on setup" ? [label === "Memory" ? `${value} RAM` : value] : [];
  }).join(" · ");

const monthOf = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(new Date(iso));

interface RowsProps {
  items: Invoice[];
  role: Role;
  /** Names who was billed: for invoices you issued. */
  showBillTo?: boolean;
  /** Tags each row as a customer invoice or your cost: for lists that mix both. */
  showKind?: boolean;
  /** Month headers, for long lists. */
  grouped?: boolean;
  page?: number;
}

function Row({
  invoice,
  role,
  showBillTo,
  showKind,
  onOpen,
}: { invoice: Invoice; onOpen: () => void } & Pick<RowsProps, "role" | "showBillTo" | "showKind">) {
  const receipt = invoice.kind === "deposit_receipt";
  const void_ = invoice.status === "void";
  const Icon = receipt ? Receipt : FileText;
  return (
    <li className="relative flex items-center gap-2 px-4 py-3.5 sm:gap-3 sm:px-5 transition-colors hover:bg-muted/40">
      <span
        className={cn(
          "hidden size-9 shrink-0 place-items-center rounded-lg sm:grid",
          void_ ? "bg-muted text-muted-foreground" : "bg-primary/10 text-brand-ink",
        )}
      >
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold">
          <button
            type="button"
            onClick={onOpen}
            className="whitespace-nowrap rounded-sm font-mono text-xs sm:text-sm after:absolute after:inset-0 hover:text-brand-ink focus-visible:outline-2 focus-visible:outline-ring"
            aria-label={`Open ${invoice.number}`}
          >
            {invoice.number}
          </button>
          {showKind && !receipt && (
            <ToneBadge tone={invoice.kind === "customer_charge" ? "brand" : "neutral"}>
              {invoice.kind === "customer_charge" ? "Customer" : "Your cost"}
            </ToneBadge>
          )}
          {void_ && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span
                  tabIndex={0}
                  className="relative z-10 rounded-sm focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <ToneBadge tone="neutral">Void</ToneBadge>
                </span>
              </TooltipTrigger>
              <TooltipContent className="max-w-64">
                {invoice.void_reason ?? "This invoice was cancelled."}
              </TooltipContent>
            </Tooltip>
          )}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {receipt ? "Deposit receipt" : invoice.description}
          {showBillTo && ` · ${invoice.bill_to.name}`}
        </p>
        {invoice.server && <p className="truncate text-xs text-muted-foreground">{specSummary(invoice)}</p>}
        <p className="text-xs text-muted-foreground">{formatDate(invoice.issued_at, false)}</p>
      </div>
      <span
        className={cn(
          "shrink-0 text-right text-sm font-semibold tabular-nums sm:text-base",
          void_ && "text-muted-foreground line-through",
        )}
      >
        {formatMoney(toMinor(invoice.total), invoice.currency)}
      </span>
      <PrintInvoiceButton role={role} invoice={invoice} className="relative z-10 shrink-0" />
    </li>
  );
}

function InvoiceRows({ items, role, showBillTo, showKind, grouped, page = PAGE }: RowsProps) {
  const [limit, setLimit] = useState(page);
  const [open, setOpen] = useState<number | null>(null);
  const visible = items.slice(0, limit);
  const groups = grouped
    ? visible.reduce<{ month: string; rows: Invoice[] }[]>((acc, invoice) => {
        const month = monthOf(invoice.issued_at);
        if (acc.at(-1)?.month === month) acc.at(-1)!.rows.push(invoice);
        else acc.push({ month, rows: [invoice] });
        return acc;
      }, [])
    : [{ month: "", rows: visible }];

  return (
    <>
      {groups.map(({ month, rows }) => (
        <section key={month || "all"} aria-label={month || undefined}>
          {month && (
            <h3 className="bg-muted/50 px-5 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {month}
            </h3>
          )}
          <ul className="divide-y divide-border">
            {rows.map((invoice) => (
              <Row
                key={invoice.id}
                invoice={invoice}
                role={role}
                showBillTo={showBillTo}
                showKind={showKind}
                onOpen={() => setOpen(invoice.id)}
              />
            ))}
          </ul>
        </section>
      ))}
      {items.length > limit && (
        <div className="border-t border-border p-3 text-center">
          <Button variant="outline" size="sm" onClick={() => setLimit((n) => n + page)}>
            Show more
          </Button>
        </div>
      )}
      <InvoiceDialog role={role} id={open} onClose={() => setOpen(null)} />
    </>
  );
}

const EMPTY_TEXT = "An invoice is issued for every server order and renewal, and a receipt for every approved deposit.";

/** Full list with search, a kind filter and month headers. `actions` sits next to the filters. */
export function InvoicesPanel({
  items,
  role,
  showBillTo = false,
  actions,
  emptyText = EMPTY_TEXT,
}: Omit<RowsProps, "showKind" | "page" | "grouped"> & { actions?: ReactNode; emptyText?: string }) {
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState<Kind>("all");

  const counts = useMemo(
    () => ({
      invoices: items.filter((i) => i.kind !== "deposit_receipt").length,
      receipts: items.filter((i) => i.kind === "deposit_receipt").length,
      void: items.filter((i) => i.status === "void").length,
    }),
    [items],
  );

  const needle = search.trim().toLowerCase();
  const matches = items.filter(
    (i) =>
      (kind === "all" ||
        (kind === "void" ? i.status === "void" : (i.kind === "deposit_receipt") === (kind === "receipts"))) &&
      (!needle ||
        [i.number, i.description, i.bill_to.name, i.bill_to.email ?? ""].some((v) => v.toLowerCase().includes(needle))),
  );

  if (!items.length) {
    return (
      <Card>
        <EmptyState icon={FileText} title="No invoices yet" description={emptyText} />
      </Card>
    );
  }

  return (
    <Card className="scroll-mt-16 gap-0 overflow-clip py-0">
      <StickyToolbar className="flex flex-wrap items-center justify-between gap-3 rounded-t-xl p-4">
        <div className="relative w-full sm:w-72">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <TextField
            type="search"
            aria-label="Search invoices"
            placeholder={showBillTo ? "Number, server or customer" : "Number or server"}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Chips
            label="Show"
            value={kind}
            onChange={setKind}
            options={[
              { value: "all", label: "All", count: items.length },
              { value: "invoices", label: "Invoices", count: counts.invoices },
              { value: "receipts", label: "Receipts", count: counts.receipts },
              ...(counts.void ? [{ value: "void" as const, label: "Void", count: counts.void }] : []),
            ]}
          />
          {actions}
        </div>
      </StickyToolbar>
      {matches.length ? (
        <InvoiceRows key={`${kind}-${needle}`} items={matches} role={role} showBillTo={showBillTo} grouped />
      ) : (
        <p className="px-5 py-10 text-center text-sm text-muted-foreground">No invoices match.</p>
      )}
    </Card>
  );
}

interface Query {
  isPending: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => unknown;
}

/** A short invoice list inside another page (a server, a customer). */
export function InvoicesCard({
  title = "Invoices",
  description,
  query,
  items,
  ...rows
}: Omit<RowsProps, "items" | "page" | "grouped"> & {
  title?: string;
  description?: string;
  query: Query;
  items?: Invoice[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  // The card appears after its page has loaded, too late for the browser to follow a `#invoices` link.
  useEffect(() => {
    if (window.location.hash === "#invoices") ref.current?.scrollIntoView();
  }, []);

  return (
    <Card ref={ref} id="invoices" className="scroll-mt-20 gap-0 overflow-hidden pb-0">
      <CardHeader className="pb-4">
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <div className="border-t border-border">
        {query.isPending ? (
          <ListSkeleton />
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        ) : items?.length ? (
          <InvoiceRows items={items} page={5} {...rows} />
        ) : (
          <p className="px-5 py-6 text-center text-sm text-muted-foreground">No invoices yet.</p>
        )}
      </div>
    </Card>
  );
}
