import type { ReactNode } from "react";

/** The welcome panel at the top of a dashboard. */
export function HeroBanner({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="relative mb-5 overflow-hidden rounded-3xl border border-line bg-surface shadow-card spotlight">
      <div aria-hidden className="pointer-events-none absolute inset-0 grid-bg opacity-70" />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-24 size-72 animate-float rounded-full bg-brand-1/20 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 left-1/4 size-64 animate-float rounded-full bg-brand-2/20 blur-3xl [animation-delay:-4s]"
      />
      <div aria-hidden className="absolute inset-x-0 top-0 h-1 bg-brand-gradient" />
      <div className="relative flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="min-w-0 stagger">{children}</div>
        {aside}
      </div>
    </section>
  );
}
