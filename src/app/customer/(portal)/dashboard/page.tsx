import type { Metadata } from "next";
import { CustomerDashboard } from "@/features/account/customer-dashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default function Page() {
  return <CustomerDashboard />;
}
