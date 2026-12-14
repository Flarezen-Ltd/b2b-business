import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSite } from "@/lib/server/site";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const site = await getSite();
  // The reseller console only exists on the platform's own domain.
  if (site.area === "portal" && !site.local) redirect("/customer/login");
  return children;
}
