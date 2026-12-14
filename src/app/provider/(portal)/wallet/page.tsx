import type { Metadata } from "next";
import { ProviderWallet } from "@/features/wallet/wallet-view";

export const metadata: Metadata = { title: "Funds & wallet" };

export default async function Page({ searchParams }: PageProps<"/provider/wallet">) {
  const { tab, add } = await searchParams;
  return <ProviderWallet initialTab={typeof tab === "string" ? tab : undefined} addFunds={add === "1"} />;
}
