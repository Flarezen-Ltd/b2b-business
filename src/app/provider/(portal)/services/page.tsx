import type { Metadata } from "next";
import { CustomerServers } from "@/features/provider/customer-servers";

export const metadata: Metadata = { title: "Services" };

export default function Page() {
  return <CustomerServers />;
}
