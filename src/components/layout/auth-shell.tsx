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
    <div className="relative grid min-h-dvh grid-cols-1 lg:grid-cols-[1.05fr_1fr]">
      <aside className="dark relative hidden overflow-hidden bg-background text-foreground lg:block">
        <div className="grid-bg absolute inset-0 opacity-40" />
        <div className="absolute top-1/4 -left-24 size-[420px] animate-float rounded-full bg-brand-1/25 blur-[110px]" />
        <div className="absolute -right-20 bottom-0 size-[380px] animate-float rounded-full bg-brand-2/35 blur-[120px] [animation-delay:-3s]" />
        <div className="relative flex h-full flex-col justify-between gap-10 p-12 xl:p-16">
          <Link href="/" aria-label={`${name} home`} className="self-start">
            <Logo className="h-9" />
          </Link>
          <div className="max-w-lg animate-fade-up">
            <p className="mb-3 text-xs font-semibold tracking-[0.2em] text-brand-1 uppercase">{ROLE_LABEL[role]}</p>
            <h2 className="font-display text-4xl leading-tight font-semibold xl:text-5xl">
              {copy.title}
              <br />
              <span className="text-brand-gradient">{copy.accent}</span>
            </h2>
            <ul className="stagger mt-10 space-y-5">
              {copy.perks.map((p) => (
                <li key={p.title} className="flex gap-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl border bg-foreground/5 text-brand-1">
                    <p.icon className="size-5" />
                  </span>
                  <span>
                    <span className="block font-medium">{p.title}</span>
                    <span className="text-sm text-muted-foreground">{p.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} {name}. All rights reserved.
          </p>
        </div>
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
        <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center py-10">
          <Logo className="mb-8 h-7 self-start lg:hidden" />
          <div className="animate-fade-up">{children}</div>
        </div>
      </main>
    </div>
  );
}
