import type { Metadata } from "next";
import { WalletView } from "@/features/wallet/wallet-view";

export const metadata: Metadata = { title: "Wallet" };

export default async function Page({ searchParams }: PageProps<"/customer/wallet">) {
  const { tab, add } = await searchParams;
  return <WalletView role="customer" initialTab={typeof tab === "string" ? tab : undefined} addFunds={add === "1"} />;
}
