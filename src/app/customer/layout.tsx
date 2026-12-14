import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSite } from "@/lib/server/site";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const site = await getSite();
  // Customer accounts only exist on a reseller's verified domain.
  if (site.area === "reseller" && !site.local) redirect("/provider/login");
  return children;
}
