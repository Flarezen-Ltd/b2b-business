import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import { cookies } from "next/headers";
import { connection } from "next/server";
import type { CSSProperties } from "react";
import { AppProviders } from "@/components/providers/app-providers";
import { BrandProvider } from "@/components/providers/brand-provider";
import { getSite } from "@/lib/server/site";
import { contrastOn } from "@/lib/utils/format";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  // A host the API doesn't know shows nothing of the platform.
  if (!site.area) return { title: "Site not found", icons: { icon: "data:," } };
  // Tenant portals get their own icon (or none), never the platform's.
  const icon = site.favicon ?? site.logo ?? (site.area === "portal" ? "data:," : "/icon.png");
  return {
    title: { default: site.name, template: `%s · ${site.name}` },
    description:
      site.area === "portal"
        ? `Sign in to your ${site.name} account.`
        : "Launch your own whitelabel customer portal on your own domain.",
    applicationName: site.name,
    icons: { icon },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafbfc" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0f14" },
  ],
  width: "device-width",
  initialScale: 1,
};

/** Re-themes the whole design system from the single brand colour the API provides. */
function brandStyle(color: string | null): CSSProperties | undefined {
  if (!color) return undefined;
  return {
    "--primary": color,
    "--primary-foreground": contrastOn(color),
    "--ring": color,
    "--sidebar-primary": color,
    "--sidebar-primary-foreground": contrastOn(color),
    "--chart-1": color,
  } as CSSProperties;
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Per-request nonce CSP requires dynamic rendering.
  await connection();
  const [site, cookieStore] = await Promise.all([getSite(), cookies()]);
  const dark = cookieStore.get("theme")?.value !== "light";

  return (
    <html
      lang="en"
      className={`${GeistMono.variable} ${dark ? "dark" : ""}`}
      style={brandStyle(site.color)}
      suppressHydrationWarning
    >
      <body>
        <BrandProvider site={site}>
          <AppProviders>{children}</AppProviders>
        </BrandProvider>
      </body>
    </html>
  );
}
