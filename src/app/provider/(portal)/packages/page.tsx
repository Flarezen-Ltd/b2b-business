import type { Metadata } from "next";
import { ProviderPackages } from "@/features/packages/provider-packages";

export const metadata: Metadata = { title: "Packages" };

export default function Page() {
  return <ProviderPackages />;
}
