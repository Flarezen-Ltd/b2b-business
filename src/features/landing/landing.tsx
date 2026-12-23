"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { useBrand } from "@/components/providers/brand-provider";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { BrandDemo } from "./brand-demo";
import { PLATFORM, PORTAL } from "./content";
import { LandingButton } from "./landing-button";
import { Faq, Guide, ItemGrid, RoleCards, Section } from "./sections";
import { Spotlight } from "./spotlight";
import { ProductTour } from "./tour";

export function Landing() {
  const { area, name, supportEmail } = useBrand();
  const page = area === "portal" ? PORTAL : PLATFORM;
  const links = [
    ["features", "Features"],
    ["tour", "Screens"],
    ["how-it-works", "How it works"],
    ["security", "Security"],
    ["faq", "FAQ"],
  ];

  return (
    <div className="landing relative flex min-h-dvh flex-col overflow-x-clip">
      <Spotlight />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[720px] grid-bg" />
      <div className="pointer-events-none absolute -top-40 left-1/2 size-[560px] -translate-x-1/2 animate-float rounded-full bg-brand-1/20 blur-[130px]" />
      <div className="pointer-events-none absolute -left-40 top-80 size-[420px] animate-float rounded-full bg-brand-2/15 blur-[120px] [animation-delay:-3s]" />

      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex h-18 w-full max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
          <Link href="/" aria-label={`${name} home`} className="min-w-0">
            <Logo />
          </Link>
          <nav
            aria-label="Page sections"
            className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex"
          >
            {links.map(([id, label]) => (
              <a key={id} href={`#${id}`} className="transition-colors hover:text-foreground">
                {label}
              </a>
            ))}
          </nav>
          <nav aria-label="Primary" className="flex shrink-0 items-center gap-2">
            <ThemeToggle className="rounded-xl" />
            <LandingButton href="/login" size="sm" variant="secondary">
              Sign in
            </LandingButton>
            <LandingButton href="/register" size="sm" className="hidden sm:inline-flex">
              {page.cta}
            </LandingButton>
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
            <span className="animate-gradient bg-[linear-gradient(90deg,var(--brand-1),color-mix(in_srgb,var(--brand-1)_45%,var(--foreground)),var(--brand-1))] bg-[length:200%_100%] bg-clip-text text-transparent">
              {page.accent}
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-base text-muted-foreground sm:text-lg">{page.text}</p>
          <div className="mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <LandingButton href="/register" size="lg">
              {page.cta} <ArrowRight className="size-4" />
            </LandingButton>
            <LandingButton href="/login" size="lg" variant="outline">
              I have an account
            </LandingButton>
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

        <Section id="features" title={page.featuresTitle} text={page.featuresText}>
          <ItemGrid items={page.features} className="sm:grid-cols-2 lg:grid-cols-3" />
        </Section>

        <Section id="tour" title="See every page in action" text={page.tourText} className="max-w-7xl">
          <ProductTour groups={page.role === "provider" ? ["console", "portal"] : ["portal"]} />
        </Section>

        {page.roles && (
          <Section id="roles" title="Two sides, one platform" text="Who does what, and where.">
            <RoleCards roles={page.roles} />
          </Section>
        )}

        {page.checklist && (
          <Section id="before-you-start" title="Before you start" text="Keep these ready and setup goes quickly.">
            <ItemGrid items={page.checklist} className="sm:grid-cols-2 lg:grid-cols-4" />
          </Section>
        )}

        <Section id="how-it-works" title={page.guideTitle} text={page.guideText} className="max-w-3xl">
          <Guide steps={page.guide} />
        </Section>

        <Section id="security" title="Built to be trusted">
          <ItemGrid items={page.security} className="sm:grid-cols-2 lg:grid-cols-4" />
        </Section>

        <Section id="faq" title="Common questions" className="max-w-3xl">
          <Faq items={page.faq} />
        </Section>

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
            <p className="relative mx-auto mt-3 max-w-xl opacity-90">{page.closingText}</p>
            <Link
              href="/register"
              className="relative mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-white px-7 font-semibold text-slate-900 shadow-lg shine transition-transform hover:-translate-y-0.5"
            >
              {page.cta} <ArrowRight className="size-4" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-5 py-6 text-sm text-muted-foreground sm:flex-row sm:px-8">
          <p>
            © {new Date().getFullYear()} {name}. All rights reserved.
          </p>
          <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-5 gap-y-2">
            {links.map(([id, label]) => (
              <a key={id} href={`#${id}`} className="hover:text-foreground">
                {label}
              </a>
            ))}
            <Link href="/login" className="hover:text-foreground">
              Sign in
            </Link>
          </nav>
          {supportEmail && (
            <a href={`mailto:${supportEmail}`} className="break-all hover:text-foreground">
              {supportEmail}
            </a>
          )}
        </div>
      </footer>
    </div>
  );
}
