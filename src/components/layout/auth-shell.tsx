"use client";

import { ArrowLeft, FileCheck2, Globe2, LifeBuoy, Lock, Palette, ShieldCheck } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useBrand } from "@/components/providers/brand-provider";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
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
        text: "Every account is confirmed with a one-time email code.",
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
    <div className="relative grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-[#030a15] text-white lg:block">
        <div className="absolute inset-0 grid-bg opacity-40" />
        <div className="absolute -left-24 top-1/4 size-[420px] animate-float rounded-full bg-brand-1/25 blur-[110px]" />
        <div className="absolute -right-20 bottom-0 size-[380px] animate-float rounded-full bg-brand-2/35 blur-[120px] [animation-delay:-3s]" />
        <div className="relative flex h-full flex-col justify-between gap-10 p-12 xl:p-16">
          <Link href="/" aria-label={`${name} home`}>
            <Logo className="h-9" onDark />
          </Link>
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-brand-1">{ROLE_LABEL[role]}</p>
            <h2 className="font-display text-4xl font-semibold leading-tight xl:text-5xl">
              {copy.title}
              <br />
              <span className="text-brand-gradient">{copy.accent}</span>
            </h2>
            <ul className="mt-10 space-y-5">
              {copy.perks.map((p) => (
                <li key={p.title} className="flex gap-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/5 text-brand-1">
                    <p.icon className="size-5" />
                  </span>
                  <span>
                    <span className="block font-medium">{p.title}</span>
                    <span className="text-sm text-white/60">{p.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-xs text-white/40">
            © {new Date().getFullYear()} {name}. All rights reserved.
          </p>
        </div>
      </aside>

      <main className="relative flex min-w-0 flex-col px-5 py-6 sm:px-10">
        <div className="mb-6 flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
            <ArrowLeft className="size-4" />
            Home
          </Link>
          <div className="flex items-center gap-3">
            {/* Both areas are only reachable from one host during local development. */}
            {local && (
              <Link
                href={`/${role === "provider" ? "customer" : "provider"}/login`}
                className="text-sm text-muted hover:text-fg"
              >
                {role === "provider" ? "Customer sign in" : "Reseller sign in"}
              </Link>
            )}
            <ThemeToggle />
          </div>
        </div>
        <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center py-6">
          <Logo className="mb-8 self-start lg:hidden" />
          <div className="animate-fade-up">{children}</div>
        </div>
      </main>
    </div>
  );
}
