"use client";

import {
  ArrowRight,
  FileCheck2,
  Globe2,
  LifeBuoy,
  Lock,
  MailCheck,
  Palette,
  Plus,
  Sparkles,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { useBrand } from "@/components/providers/brand-provider";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { BrandDemo } from "./brand-demo";

const PLATFORM = {
  role: "provider",
  badge: "Whitelabel customer portals",
  closing: "Ready to launch your own portal?",
  faq: [
    {
      q: "Which documents do I need to get verified?",
      a: "A passport, national ID or trade licence, as a PDF, JPG or PNG of up to 10 MB.",
    },
    {
      q: "How do I connect my domain?",
      a: "Enter it under Brand & domain, add the CNAME and TXT records shown there at your domain provider, then click Verify DNS.",
    },
    {
      q: "When can I add my branding?",
      a: "As soon as your company is approved. The preview updates while you type.",
    },
    {
      q: "What will my customers see?",
      a: "A portal on your domain with your own name, logo, colour and support email.",
    },
  ],
  title: "Your own customer portal,",
  accent: "on your own domain.",
  text: "Create your company, get verified and launch a fully whitelabel portal for your customers.",
  cta: "Get started",
  stepsTitle: "Live in four steps",
  steps: [
    {
      icon: UserPlus,
      title: "Create an account",
      text: "Register and confirm your email with a one-time code.",
    },
    {
      icon: FileCheck2,
      title: "Verify your business",
      text: "Upload your documents and submit them for review.",
    },
    {
      icon: Globe2,
      title: "Connect your domain",
      text: "Add two DNS records and verify with one click.",
    },
    {
      icon: Palette,
      title: "Make it yours",
      text: "Set your portal name, logo, colour and support email.",
    },
  ],
} as const;

const PORTAL = {
  role: "customer",
  badge: "Secure account access",
  closing: "Ready when you are.",
  faq: [
    {
      q: "How do I create an account?",
      a: "Register with your details, then confirm your email with the one-time code we send you.",
    },
    {
      q: "I forgot my password. What now?",
      a: "Use “Forgot password” on the sign-in page. We email you a code to set a new one.",
    },
    {
      q: "Can I change my details later?",
      a: "Yes. Your name, phone number, picture and password can be changed under Account.",
    },
  ],
  title: "Everything about your account,",
  accent: "in one place.",
  text: "Create an account or sign in to get started.",
  cta: "Create account",
  stepsTitle: "Why you can trust it",
  steps: [
    {
      icon: MailCheck,
      title: "Verified by email",
      text: "A one-time code confirms it's really you.",
    },
    {
      icon: Lock,
      title: "Secure sessions",
      text: "Your sign-in stays protected on every device.",
    },
    {
      icon: LifeBuoy,
      title: "Real support",
      text: "Contact our team from your dashboard.",
    },
  ],
} as const;

export function Landing() {
  const { area, name, supportEmail } = useBrand();
  const page = area === "portal" ? PORTAL : PLATFORM;

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[720px] grid-bg" />
      <div className="pointer-events-none absolute -top-40 left-1/2 size-[560px] -translate-x-1/2 animate-float rounded-full bg-brand-1/20 blur-[130px]" />
      <div className="pointer-events-none absolute -left-40 top-80 size-[420px] animate-float rounded-full bg-brand-2/15 blur-[120px] [animation-delay:-3s]" />

      <header className="sticky top-0 z-30 border-b border-line/60 bg-bg/70 backdrop-blur-xl">
        <div className="mx-auto flex h-18 w-full max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
          <Link href="/" aria-label={`${name} home`} className="min-w-0">
            <Logo />
          </Link>
          <nav aria-label="Primary" className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <ButtonLink href={`/${page.role}/login`} size="sm" variant="secondary">
              Sign in
            </ButtonLink>
          </nav>
        </div>
      </header>

      <main className="relative z-10 flex-1">
        <section className="mx-auto max-w-4xl px-5 pb-14 pt-14 text-center stagger sm:px-8 sm:pt-24">
          <p className="mx-auto flex w-fit items-center gap-2 rounded-full border border-brand-1/30 bg-brand-1/10 px-4 py-1.5 text-xs font-semibold text-brand-ink">
            <Sparkles className="size-3.5" />
            {page.badge}
          </p>
          <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.1] tracking-tight sm:text-6xl lg:text-7xl">
            {page.title}
            <br />
            <span className="animate-gradient bg-[linear-gradient(90deg,var(--brand-1),color-mix(in_srgb,var(--brand-1)_45%,var(--fg)),var(--brand-1))] bg-[length:200%_100%] bg-clip-text text-transparent">
              {page.accent}
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-base text-muted sm:text-lg">{page.text}</p>
          <div className="mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <ButtonLink href={`/${page.role}/register`} size="lg">
              {page.cta} <ArrowRight className="size-4" />
            </ButtonLink>
            <ButtonLink href={`/${page.role}/login`} size="lg" variant="outline">
              I have an account
            </ButtonLink>
          </div>
        </section>

        {page.role === "provider" && (
          <section
            aria-label="Portal preview"
            className="animate-fade-up px-5 pb-24 [animation-delay:350ms] [animation-fill-mode:backwards] sm:px-8"
          >
            <BrandDemo />
          </section>
        )}

        <section className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
          <h2 className="mb-10 text-center font-display text-3xl font-semibold tracking-tight reveal sm:text-4xl">
            {page.stepsTitle}
          </h2>
          <ol className={`grid gap-4 sm:grid-cols-2 ${page.steps.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
            {page.steps.map((step, i) => (
              <li key={step.title} className="reveal">
                <div className="group relative h-full overflow-hidden rounded-2xl border border-line bg-surface/80 p-6 shadow-card spotlight lift">
                  <span
                    aria-hidden
                    className="absolute right-4 top-2 font-display text-6xl font-bold text-fg/5 transition-colors duration-300 group-hover:text-brand-1/25"
                  >
                    {i + 1}
                  </span>
                  <span className="mb-5 grid size-12 place-items-center rounded-xl bg-brand-1/10 text-brand-ink transition-all duration-300 group-hover:-rotate-6 group-hover:scale-110 group-hover:bg-brand-gradient group-hover:text-brand-fg">
                    <step.icon className="size-6" />
                  </span>
                  <h3 className="font-display text-lg font-semibold">{step.title}</h3>
                  <p className="mt-1.5 text-sm text-muted">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto max-w-3xl px-5 pb-24 sm:px-8">
          <h2 className="mb-8 text-center font-display text-3xl font-semibold tracking-tight reveal sm:text-4xl">
            Common questions
          </h2>
          <div className="space-y-3">
            {page.faq.map((item) => (
              <details
                key={item.q}
                name="faq"
                className="group rounded-2xl border border-line bg-surface/80 shadow-card transition-colors reveal open:border-brand-1/50"
              >
                <summary className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl p-5 font-medium">
                  {item.q}
                  <Plus className="size-5 shrink-0 text-brand-ink transition-transform duration-300 group-open:rotate-45" />
                </summary>
                <p className="px-5 pb-5 text-sm text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-brand-gradient px-6 py-14 text-center text-brand-fg reveal">
            <div
              aria-hidden
              className="absolute -left-16 -top-20 size-64 animate-float rounded-full bg-white/20 blur-3xl"
            />
            <div
              aria-hidden
              className="absolute -bottom-24 -right-10 size-72 animate-float rounded-full bg-black/20 blur-3xl [animation-delay:-4s]"
            />
            <h2 className="relative font-display text-3xl font-semibold tracking-tight sm:text-4xl">{page.closing}</h2>
            <Link
              href={`/${page.role}/register`}
              className="relative mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-white px-7 font-semibold text-slate-900 shadow-lg shine transition-transform hover:-translate-y-0.5"
            >
              {page.cta} <ArrowRight className="size-4" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-5 py-6 text-sm text-muted sm:flex-row sm:px-8">
          <p>
            © {new Date().getFullYear()} {name}. All rights reserved.
          </p>
          {supportEmail && (
            <a href={`mailto:${supportEmail}`} className="break-all hover:text-fg">
              {supportEmail}
            </a>
          )}
        </div>
      </footer>
    </div>
  );
}
