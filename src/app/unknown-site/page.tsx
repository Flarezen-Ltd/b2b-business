import type { Metadata } from "next";

export const metadata: Metadata = { title: "Site not found", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Site not found</h1>
        <p className="text-sm text-muted-foreground">There is nothing at this address. Check the link and try again.</p>
      </div>
    </main>
  );
}
