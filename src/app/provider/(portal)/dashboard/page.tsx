import type { Metadata } from "next";
import { ProviderDashboard } from "@/features/provider/dashboard-view";

export const metadata: Metadata = { title: "Dashboard" };

export default function Page() {
  return <ProviderDashboard />;
}
