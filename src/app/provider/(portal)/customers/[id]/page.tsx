import type { Metadata } from "next";
import { CustomerDetail } from "@/features/provider/customers-view";

export const metadata: Metadata = { title: "Customer" };

export default function Page() {
  return <CustomerDetail />;
}
