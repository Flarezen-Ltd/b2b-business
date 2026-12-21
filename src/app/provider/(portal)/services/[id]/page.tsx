import type { Metadata } from "next";
import { ServerDetail } from "@/features/servers/server-detail";

export const metadata: Metadata = { title: "Service" };

export default function Page() {
  return <ServerDetail />;
}
