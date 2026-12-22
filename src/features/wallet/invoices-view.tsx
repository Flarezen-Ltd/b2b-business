"use client";

import { Ban, Download, FileText, Receipt } from "lucide-react";
import { useState } from "react";
import { useBrand } from "@/components/providers/brand-provider";
import { Stagger } from "@/components/shared/motion";
import { PageHeader } from "@/components/shared/page-header";
import { PeriodPicker, usePeriod } from "@/components/shared/period-picker";
import { StatCard } from "@/components/shared/stat-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ActiveGate } from "@/features/provider/active-gate";
import type { Role } from "@/lib/auth/roles";
import { saveCsv } from "@/lib/utils/files";
import { formatMoney, sumMinor } from "@/lib/utils/money";
import type { Invoice } from "@/types/api";
import { KIND_LABEL } from "./invoice-dialog";
import { InvoicesPanel } from "./invoices-panel";
import { ListState } from "./parts";
import { useCustomerInvoices, useInvoices } from "./queries";

export function CustomerInvoicesView() {
  const invoices = useInvoices("customer");
  return (
    <>
      <PageHeader
        title="Invoices"
        description="An invoice for every order and renewal, and a receipt for every deposit. Open one to see the details or download it as PDF."
      />
      <ListState query={invoices}>
        <InvoicesPanel items={invoices.data ?? []} role="customer" />
      </ListState>
    </>
  );
}

function exportInvoices(name: string, items: Invoice[]) {
  saveCsv(`${name}-${new Date().toISOString().slice(0, 10)}.csv`, [
    ["Number", "Type", "Status", "Issued", "Billed to", "Email", "Description", "Total", "Currency"],
    ...items.map((i) => [
      i.number,
      KIND_LABEL[i.kind],
      i.status,
      i.issued_at,
      i.bill_to.name,
      i.bill_to.email,
      i.description,
      i.total,
      i.currency,
    ]),
  ]);
}

function Totals({ items }: { items: Invoice[] | undefined }) {
  const issued = items?.filter((i) => i.status === "issued");
  const charges = issued?.filter((i) => i.kind !== "deposit_receipt");
  const receipts = issued?.filter((i) => i.kind === "deposit_receipt");
  const voided = items?.filter((i) => i.status === "void");
  const money = (list: Invoice[] | undefined) => (list ? formatMoney(sumMinor(list, (i) => i.total)) : null);
  return (
    <Stagger className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
      <StatCard icon={FileText} label="Invoiced" value={money(charges)} hint={`${charges?.length ?? 0} invoices`} />
      <StatCard
        icon={Receipt}
        label="Deposits received"
        value={money(receipts)}
        hint={`${receipts?.length ?? 0} receipts`}
      />
      <StatCard icon={Ban} label="Void" value={money(voided)} hint="Refused orders, refunded" tone="neutral" />
    </Stagger>
  );
}

function Tab({
  query,
  role,
  issued,
  file,
}: {
  query: ReturnType<typeof useInvoices>;
  role: Role;
  issued: boolean;
  file: string;
}) {
  return (
    <div className="space-y-5">
      <Totals items={query.data} />
      <ListState query={query}>
        <InvoicesPanel
          items={query.data ?? []}
          role={role}
          showBillTo={issued}
          emptyText="Nothing was issued in this period."
          actions={
            <Button
              variant="outline"
              size="sm"
              disabled={!query.data?.length}
              onClick={() => exportInvoices(file, query.data ?? [])}
            >
              <Download className="size-4" /> Export CSV
            </Button>
          }
        />
      </ListState>
    </div>
  );
}

function ProviderInvoices({ initialTab }: { initialTab?: string }) {
  const { name } = useBrand();
  const [tab, setTab] = useState(initialTab === "received" ? "received" : "issued");
  const period = usePeriod();
  const filter = period.invalid ? {} : period.range;
  const issued = useCustomerInvoices(filter);
  const received = useInvoices("provider", filter);
  return (
    <div className="space-y-5">
      <Card className="py-0">
        <PeriodPicker period={period} />
      </Card>
      <Tabs value={tab} onValueChange={setTab} className="gap-4">
        <TabsList aria-label="Invoices">
          <TabsTrigger value="issued">To your customers</TabsTrigger>
          <TabsTrigger value="received">From {name}</TabsTrigger>
        </TabsList>
        <TabsContent value="issued">
          <Tab query={issued} role="provider" issued file="customer-invoices" />
        </TabsContent>
        <TabsContent value="received">
          <Tab query={received} role="provider" issued={false} file={`${name.toLowerCase()}-invoices`} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export function ProviderInvoicesView({ initialTab }: { initialTab?: string }) {
  const { name } = useBrand();
  return (
    <ActiveGate
      title="Invoices"
      description={`What you billed your customers, and what ${name} billed you. Open one for details, or export a period for your accountant.`}
    >
      <ProviderInvoices initialTab={initialTab} />
    </ActiveGate>
  );
}
