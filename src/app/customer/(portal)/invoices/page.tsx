import type { Metadata } from "next";
import { CustomerInvoicesView } from "@/features/wallet/invoices-view";

export const metadata: Metadata = { title: "Invoices" };

export default function Page() {
  return <CustomerInvoicesView />;
}
