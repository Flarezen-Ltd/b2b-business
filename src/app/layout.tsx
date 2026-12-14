import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Outfit } from "next/font/google";
import { cookies } from "next/headers";
import { connection } from "next/server";
import type { CSSProperties } from "react";
import { AppProviders } from "@/components/providers/app-providers";
import { BrandProvider } from "@/components/providers/brand-provider";
import { getSite } from "@/lib/server/site";
import { contrastOn } from "@/lib/utils/format";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});
const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  display: "swap",
});
const mono = JetBrains_Mono({
  variable: "--font-mono-face",
  subsets: ["latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  // Tenant portals get their own icon (or none), never the platform's.
  const icon = site.logo ?? (site.area === "portal" ? "data:," : "/icon.png");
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
    { media: "(prefers-color-scheme: light)", color: "#f3f7fc" },
    { media: "(prefers-color-scheme: dark)", color: "#030a15" },
  ],
  width: "device-width",
  initialScale: 1,
};

/** Re-themes the whole design system from the single brand colour the API provides. */
function brandStyle(color: string | null): CSSProperties | undefined {
  if (!color) return undefined;
  return {
    "--brand-1": color,
    "--brand-2": `color-mix(in srgb, ${color} 85%, black)`,
    "--brand-fg": contrastOn(color),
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
      className={`${inter.variable} ${outfit.variable} ${mono.variable} ${dark ? "dark" : ""}`}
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
