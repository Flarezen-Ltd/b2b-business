import type { Metadata } from "next";
import { ProviderInvoicesView } from "@/features/wallet/invoices-view";

export const metadata: Metadata = { title: "Invoices" };

export default async function Page({ searchParams }: PageProps<"/provider/invoices">) {
  const { tab } = await searchParams;
  return <ProviderInvoicesView initialTab={typeof tab === "string" ? tab : undefined} />;
}
