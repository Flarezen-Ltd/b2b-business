import type { Metadata } from "next";
import { CustomerTransactionsView } from "@/features/wallet/transactions-view";

export const metadata: Metadata = { title: "Transactions" };

export default function Page() {
  return <CustomerTransactionsView />;
}
