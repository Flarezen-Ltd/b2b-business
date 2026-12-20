"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { useBrand } from "@/components/providers/brand-provider";
import { ButtonLink } from "@/components/shared/button-link";
import { Logo } from "@/components/shared/logo";
import { Reveal, Stagger, StaggerItem } from "@/components/shared/motion";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { BrandDemo } from "./brand-demo";
import { PLATFORM, PORTAL } from "./content";
import { Faq, Guide, ItemGrid, RoleCards, Section } from "./sections";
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
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-6 px-5 sm:px-8 md:grid md:grid-cols-[1fr_auto_1fr]">
          <Link href="/" aria-label={`${name} home`} className="min-w-0 justify-self-start">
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
          <nav aria-label="Primary" className="flex shrink-0 items-center gap-2 justify-self-end">
            <ThemeToggle />
            <ButtonLink href={`/${page.role}/login`} size="sm" variant="outline">
              Sign in
            </ButtonLink>
            <ButtonLink href={`/${page.role}/register`} size="sm" className="hidden sm:inline-flex">
              {page.cta}
            </ButtonLink>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-4xl px-5 pb-14 pt-14 text-center sm:px-8 sm:pt-24">
          <Stagger>
            <StaggerItem>
              <p className="mx-auto flex w-fit items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-xs">
                <Sparkles className="size-3.5 text-primary" />
                {page.badge}
              </p>
            </StaggerItem>
            <StaggerItem>
              <h1 className="mt-6 text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                {page.title} <span className="text-muted-foreground">{page.accent}</span>
              </h1>
            </StaggerItem>
            <StaggerItem>
              <p className="mx-auto mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">{page.text}</p>
            </StaggerItem>
            <StaggerItem>
              <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
                <ButtonLink href={`/${page.role}/register`} size="lg">
                  {page.cta} <ArrowRight />
                </ButtonLink>
                <ButtonLink href={`/${page.role}/login`} size="lg" variant="outline">
                  I have an account
                </ButtonLink>
              </div>
            </StaggerItem>
          </Stagger>
        </section>

        {page.role === "provider" && (
          <section aria-label="Portal preview" className="px-5 pb-20 sm:px-8">
            <Reveal>
              <BrandDemo />
            </Reveal>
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

        <section className="border-t px-5 py-20 sm:px-8">
          <Reveal className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 rounded-xl border bg-card p-8 sm:flex-row sm:items-center sm:p-10">
            <div className="max-w-xl">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{page.closing}</h2>
              <p className="mt-2 text-muted-foreground">{page.closingText}</p>
            </div>
            <ButtonLink href={`/${page.role}/register`} size="lg" className="shrink-0">
              {page.cta} <ArrowRight />
            </ButtonLink>
          </Reveal>
        </section>
      </main>

      <footer className="border-t">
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
            <Link href={`/${page.role}/login`} className="hover:text-foreground">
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
