import type { ReactNode } from "react";

/** The welcome panel at the top of a dashboard. */
export function HeroBanner({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="spotlight relative mb-5 overflow-hidden rounded-3xl border bg-card shadow-card">
      <div aria-hidden className="grid-bg pointer-events-none absolute inset-0 opacity-70" />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-16 size-72 animate-float rounded-full bg-brand-1/20 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 left-1/4 size-64 animate-float rounded-full bg-brand-2/20 blur-3xl [animation-delay:-4s]"
      />
      <div aria-hidden className="bg-brand-gradient absolute inset-x-0 top-0 h-1" />
      <div className="relative flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="stagger min-w-0">{children}</div>
        {aside}
      </div>
    </section>
  );
}
