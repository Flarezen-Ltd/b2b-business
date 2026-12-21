"use client";

import { ArrowLeft, FileCheck2, Globe2, LifeBuoy, Lock, Palette, ShieldCheck } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useBrand } from "@/components/providers/brand-provider";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { ROLE_LABEL } from "@/config/nav";
import type { Role } from "@/lib/auth/roles";

const COPY = {
  provider: {
    title: "Your cloud brand,",
    accent: "on your own domain.",
    perks: [
      {
        icon: FileCheck2,
        title: "Simple verification",
        text: "Upload your documents and track the review in one place.",
      },
      {
        icon: Globe2,
        title: "Custom domain",
        text: "Point your domain and your customer portal goes live.",
      },
      {
        icon: Palette,
        title: "Fully whitelabel",
        text: "Your name, logo and colours — everywhere your customers look.",
      },
    ],
  },
  customer: {
    title: "Welcome to",
    accent: "your account.",
    perks: [
      {
        icon: ShieldCheck,
        title: "Verified accounts",
        text: "Every account is confirmed with a code sent to your phone.",
      },
      {
        icon: Lock,
        title: "Protected sessions",
        text: "Your sign-in is kept in secure, script-proof cookies.",
      },
      {
        icon: LifeBuoy,
        title: "Help when you need it",
        text: "Reach our support team directly from your dashboard.",
      },
    ],
  },
};

export function AuthShell({ role, children }: { role: Role; children: ReactNode }) {
  const { name, local } = useBrand();
  const copy = COPY[role];

  return (
    <div className="grid grid-cols-1 min-h-dvh lg:grid-cols-2">
      <aside className="hidden border-r bg-muted/40 lg:flex lg:flex-col lg:justify-between lg:gap-10 lg:p-12 xl:p-16">
        <Link href="/" aria-label={`${name} home`} className="self-start">
          <Logo className="h-8" />
        </Link>
        <div className="max-w-md">
          <p className="mb-3 text-sm font-medium text-primary">{ROLE_LABEL[role]}</p>
          <h2 className="text-3xl font-semibold tracking-tight text-balance xl:text-4xl">
            {copy.title} <span className="text-muted-foreground">{copy.accent}</span>
          </h2>
          <ul className="mt-10 space-y-6">
            {copy.perks.map((p) => (
              <li key={p.title} className="flex gap-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg border bg-background text-primary">
                  <p.icon className="size-4" />
                </span>
                <span>
                  <span className="block text-sm font-medium">{p.title}</span>
                  <span className="text-sm text-muted-foreground">{p.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} {name}. All rights reserved.
        </p>
      </aside>

      <main className="flex min-w-0 flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Home
          </Link>
          <div className="flex items-center gap-2">
            {/* Both areas are only reachable from one host during local development. */}
            {local && (
              <Link
                href={`/${role === "provider" ? "customer" : "provider"}/login`}
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                {role === "provider" ? "Customer sign in" : "Reseller sign in"}
              </Link>
            )}
            <ThemeToggle />
          </div>
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <Logo className="mb-8 h-7 self-start lg:hidden" />
          {children}
        </div>
      </main>
    </div>
  );
}
