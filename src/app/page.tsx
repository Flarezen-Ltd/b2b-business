import localFont from "next/font/local";
import type { CSSProperties } from "react";
import { Landing } from "@/features/landing/landing";
import { getSite } from "@/lib/server/site";
import { contrastOn } from "@/lib/utils/format";

const inter = localFont({
  src: "../features/landing/fonts/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});
const outfit = localFont({
  src: "../features/landing/fonts/outfit-latin-wght-normal.woff2",
  variable: "--font-outfit",
  weight: "100 900",
  display: "swap",
});
const mono = localFont({
  src: "../features/landing/fonts/jetbrains-mono-latin-wght-normal.woff2",
  variable: "--font-mono-face",
  weight: "100 800",
  display: "swap",
});

export default async function Page() {
  const { color } = await getSite();
  const brand = color
    ? ({
        "--brand-1": color,
        "--brand-2": `color-mix(in srgb, ${color} 85%, black)`,
        "--brand-fg": contrastOn(color),
      } as CSSProperties)
    : undefined;

  return (
    <div className={`landing ${inter.variable} ${outfit.variable} ${mono.variable}`} style={brand}>
      <Landing />
    </div>
  );
}
