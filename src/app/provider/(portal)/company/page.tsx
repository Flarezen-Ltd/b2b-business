import type { Metadata } from "next";
import { CompanyView } from "@/features/provider/company-view";

export const metadata: Metadata = { title: "Company & KYB" };

export default function Page() {
  return <CompanyView />;
}
