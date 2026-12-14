import type { Metadata } from "next";
import { BrandView } from "@/features/provider/brand-view";

export const metadata: Metadata = { title: "Brand & domain" };

export default function Page() {
  return <BrandView />;
}
