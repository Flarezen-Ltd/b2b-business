"use client";

import { Download, FileText, Receipt } from "lucide-react";
import { useState, type ReactNode } from "react";
import { ToneBadge } from "@/components/shared/status-badge";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppMutation } from "@/hooks/use-app-mutation";
import { downloadInvoice } from "@/lib/api/endpoints";
import type { Role } from "@/lib/auth/roles";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";
import { formatMoney, toMinor } from "@/lib/utils/money";
import type { Invoice, InvoiceParty } from "@/types/api";
import { useInvoice } from "./queries";

export const KIND_LABEL: Record<Invoice["kind"], string> = {
  customer_charge: "Invoice",
  reseller_charge: "Invoice",
  deposit_receipt: "Receipt",
};

export function DownloadInvoiceButton({
  role,
  invoice,
  label,
  className,
}: {
  role: Role;
  invoice: Pick<Invoice, "id" | "number">;
  label?: string;
  className?: string;
}) {
  const download = useAppMutation({ mutationFn: () => downloadInvoice(role, invoice) });
  return (
    <Button
      variant={label ? "default" : "ghost"}
      size={label ? "default" : "icon"}
      loading={download.isPending}
      onClick={(e) => {
        e.stopPropagation();
        download.mutate();
      }}
      aria-label={label ? undefined : `Download ${invoice.number} as PDF`}
      title={label ? undefined : "Download PDF"}
      className={className}
    >
      {!download.isPending && <Download className="size-4" />}
      {label}
    </Button>
  );
}

function Party({ title, party }: { title: string; party: InvoiceParty }) {
  const lines = [party.address, party.email, party.phone].filter((v) => v && v !== party.name);
  return (
    <div className="min-w-0 space-y-0.5 text-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</p>
      <p className="font-semibold">{party.name}</p>
      {lines.map((line) => (
        <p key={line} className="whitespace-pre-line break-words text-muted-foreground">
          {line}
        </p>
      ))}
      {party.tax_id && <p className="text-muted-foreground">BIN / VAT: {party.tax_id}</p>}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

/** Everything on one invoice, with a download button. Open it with an id; `null` closes it. */
export function InvoiceSheet({ role, id, onClose }: { role: Role; id: number | null; onClose: () => void }) {
  const query = useInvoice(role, id);
  const invoice = query.data;
  const void_ = invoice?.status === "void";
  const Icon = invoice?.kind === "deposit_receipt" ? Receipt : FileText;

  return (
    <Sheet open={id !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full gap-0 sm:max-w-lg">
        <SheetHeader className="border-b border-border pr-12">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <Icon className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <SheetTitle className="font-mono text-base">
                {invoice?.number ?? <Skeleton className="h-5 w-44" />}
              </SheetTitle>
              <SheetDescription>
                {invoice ? `${KIND_LABEL[invoice.kind]} · issued ${formatDate(invoice.issued_at, false)}` : "Loading…"}
              </SheetDescription>
            </div>
            {invoice && (
              <ToneBadge tone={void_ ? "neutral" : "success"} className="ml-auto">
                {void_ ? "Void" : "Paid"}
              </ToneBadge>
            )}
          </div>
        </SheetHeader>

        <div className="flex-1 space-y-6 overflow-y-auto p-4 sm:p-6">
          {query.isError ? (
            <ErrorState error={query.error} onRetry={() => query.refetch()} />
          ) : !invoice ? (
            <div className="space-y-3" role="status" aria-label="Loading">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : (
            <>
              {void_ && invoice.void_reason && (
                <p className="rounded-xl border border-border bg-muted/60 px-3 py-2.5 text-sm text-muted-foreground">
                  {invoice.void_reason}
                </p>
              )}

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Party title="From" party={invoice.issuer} />
                <Party
                  title={invoice.kind === "deposit_receipt" ? "Received from" : "Billed to"}
                  party={invoice.bill_to}
                />
              </div>

              {invoice.server && (
                <Section title={`Server · ${invoice.server.name}`}>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-xl border border-border bg-muted/30 p-4 text-sm">
                    {invoice.server.specs.map((spec) => (
                      <div key={spec.label} className="min-w-0">
                        <dt className="text-xs text-muted-foreground">{spec.label}</dt>
                        <dd className="break-words font-medium">{spec.value}</dd>
                      </div>
                    ))}
                  </dl>
                </Section>
              )}

              <Section title="Details">
                <ul className="divide-y divide-border rounded-xl border border-border">
                  {invoice.lines.map((line, i) => (
                    <li key={i} className="flex items-start justify-between gap-4 p-4 text-sm">
                      <div className="min-w-0">
                        <p className="break-words font-medium">{line.description}</p>
                        {line.detail && <p className="text-xs text-muted-foreground">{line.detail}</p>}
                        {line.start && (
                          <p className="text-xs text-muted-foreground">
                            {formatDate(`${line.start}T00:00`, false)} – {formatDate(`${line.end}T00:00`, false)}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 tabular-nums">
                        {formatMoney(toMinor(line.amount), invoice.currency)}
                      </span>
                    </li>
                  ))}
                  <li className="flex items-center justify-between gap-4 bg-muted/40 p-4">
                    <span className="text-sm font-semibold">Total</span>
                    <span
                      className={cn(
                        "text-lg font-semibold tabular-nums",
                        void_ && "text-muted-foreground line-through",
                      )}
                    >
                      {formatMoney(toMinor(invoice.total), invoice.currency)}
                    </span>
                  </li>
                </ul>
                <p className="text-xs text-muted-foreground">
                  {void_
                    ? "Nothing is owed on this document."
                    : invoice.kind === "deposit_receipt"
                      ? "Credited to the wallet."
                      : "Paid from wallet balance."}
                </p>
              </Section>
            </>
          )}
        </div>

        <SheetFooter className="border-t border-border sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          {invoice && <DownloadInvoiceButton role={role} invoice={invoice} label="Download PDF" />}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

/** A small "Receipt" / "Invoice" button that opens the invoice in a sheet. */
export function InvoiceLink({ role, id, label = "Receipt" }: { role: Role; id: number; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative z-10 inline-flex items-center gap-1 rounded-sm text-xs font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
      >
        <Receipt className="size-3.5" aria-hidden />
        {label}
      </button>
      <InvoiceSheet role={role} id={open ? id : null} onClose={() => setOpen(false)} />
    </>
  );
}
