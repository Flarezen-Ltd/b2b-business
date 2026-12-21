import { cookies } from "next/headers";
import { AppShell } from "@/components/layout/app-shell";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const defaultOpen = (await cookies()).get("sidebar_state")?.value !== "false";
  return (
    <AppShell role="customer" defaultOpen={defaultOpen}>
      {children}
    </AppShell>
  );
}
