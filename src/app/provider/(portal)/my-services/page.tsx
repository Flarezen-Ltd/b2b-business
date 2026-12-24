import type { Metadata } from "next";
import { MyServices } from "@/features/provider/customer-servers";

export const metadata: Metadata = { title: "My services" };

export default function Page() {
  return <MyServices />;
}
