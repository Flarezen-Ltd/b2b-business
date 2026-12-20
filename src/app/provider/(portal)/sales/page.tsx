import type { Metadata } from "next";
import { SalesView } from "@/features/provider/sales-view";

export const metadata: Metadata = { title: "Sales & profit" };

export default function Page() {
  return <SalesView />;
}
