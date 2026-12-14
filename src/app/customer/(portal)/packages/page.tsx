import type { Metadata } from "next";
import { CustomerPackages } from "@/features/packages/customer-packages";

export const metadata: Metadata = { title: "Packages" };

export default function Page() {
  return <CustomerPackages />;
}
