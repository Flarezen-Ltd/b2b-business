import type { Metadata } from "next";
import { CustomerServers } from "@/features/provider/customer-servers";

export const metadata: Metadata = { title: "Customer servers" };

export default function Page() {
  return <CustomerServers />;
}
