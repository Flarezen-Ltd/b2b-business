"use client";

import { Check, Plus } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import type { Item, LandingContent } from "./content";

const card = "rounded-2xl border border-border bg-card/80 shadow-card";
const iconBox =
  "grid size-12 shrink-0 place-items-center rounded-xl bg-brand-1/10 text-brand-ink transition-all duration-300 group-hover:-rotate-6 group-hover:scale-110 group-hover:bg-brand-gradient group-hover:text-brand-fg";

export function Section({
  id,
  title,
  text,
  className,
  children,
}: {
  id: string;
  title: string;
  text?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 px-5 pb-24 sm:px-8">
      <div className={cn("mx-auto max-w-6xl", className)}>
        <div className="mx-auto mb-10 max-w-2xl text-center reveal">
          <h2 id={`${id}-title`} className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            {title}
          </h2>
          {text && <p className="mt-3 text-muted-foreground">{text}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}

export function ItemGrid({ items, className }: { items: readonly Item[]; className: string }) {
  return (
    <ul className={cn("grid gap-4", className)}>
      {items.map((item) => (
        <li key={item.title} className="reveal">
          <div className={cn(card, "group h-full p-6 spotlight lift")}>
            <span className={cn(iconBox, "mb-5")}>
              <item.icon className="size-6" />
            </span>
            <h3 className="font-display text-lg font-semibold">{item.title}</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">{item.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Points({ items, shown }: { items: readonly string[]; shown?: boolean }) {
  const staged = shown !== undefined;
  return (
    <ul className="space-y-2 text-sm">
      {items.map((point, i) => (
        <li
          key={point}
          style={staged ? { transitionDelay: shown ? `${350 + i * 110}ms` : "0ms" } : undefined}
          className={cn(
            "flex gap-2.5",
            staged && "transition-all duration-500 motion-reduce:transition-none",
            staged && !shown && "translate-x-3 opacity-0",
          )}
        >
          <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
          <span>{point}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * True while the element is on screen, and false again once it leaves, so that whatever it drives
 * plays again when the page is scrolled back over it. Visitors who prefer less motion see it all.
 */
export function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: 0.2,
      rootMargin: "0px 0px -8% 0px",
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, inView] as const;
}

export type StepState = "done" | "active" | "upcoming";
export const EASE = "transition-all ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

/**
 * Drives a vertical walkthrough. Every `[data-step]` inside the list holds one `[data-dot]`. A line
 * (`track` and `fill`) is laid between the first and last dot and fills as the middle of the screen
 * passes down it, and `current` is the step that middle is on: -1 before the list, `count` after it.
 */
export function useScrollTimeline() {
  const list = useRef<HTMLOListElement>(null);
  const track = useRef<HTMLSpanElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const [current, setCurrent] = useState(-1);

  useEffect(() => {
    const ol = list.current;
    if (!ol) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const items = [...ol.querySelectorAll<HTMLElement>("[data-step]")];
      const dots = items.map((el) => el.querySelector<HTMLElement>("[data-dot]")!);
      const centre = (el: HTMLElement) => el.getBoundingClientRect().top + el.offsetHeight / 2;
      const first = centre(dots[0]);
      const last = centre(dots[dots.length - 1]);
      const line = window.innerHeight * 0.5;
      const olTop = ol.getBoundingClientRect().top;

      if (track.current && fill.current) {
        track.current.style.top = `${first - olTop}px`;
        track.current.style.height = `${last - first}px`;
        fill.current.style.height = `${Math.min(Math.max(line - first, 0), last - first)}px`;
      }

      let next = -1;
      items.forEach((el, i) => {
        if (el.getBoundingClientRect().top <= line) next = i;
      });
      if (next === items.length - 1 && items[next].getBoundingClientRect().bottom < line) next = items.length;
      setCurrent(next);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  const goTo = (i: number) =>
    list.current?.querySelectorAll<HTMLElement>("[data-step]")[i]?.scrollIntoView({ block: "center" });
  const stateOf = (i: number): StepState => (i < current ? "done" : i === current ? "active" : "upcoming");
  return { list, track, fill, current, goTo, stateOf };
}

/** The line behind the dots. Put it first inside the list, and position it with `className`. */
export function TimelineTrack({
  track,
  fill,
  className,
}: {
  track: React.RefObject<HTMLSpanElement | null>;
  fill: React.RefObject<HTMLSpanElement | null>;
  className: string;
}) {
  return (
    <span ref={track} aria-hidden className={cn("absolute w-px bg-border", className)}>
      <span
        ref={fill}
        className="absolute inset-x-0 top-0 block bg-brand-gradient shadow-[0_0_10px_var(--brand-1)] transition-[height] duration-150 ease-out motion-reduce:transition-none"
      />
    </span>
  );
}

/** A numbered dot: outlined while ahead, glowing when current, a tick once passed. Click to jump. */
export function TimelineDot({
  index,
  state,
  shown,
  label,
  onSelect,
  className,
}: {
  index: number;
  state: StepState;
  shown: boolean;
  label: string;
  onSelect: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      data-dot
      onClick={onSelect}
      aria-label={label}
      aria-current={state === "active" ? "step" : undefined}
      className={cn(
        "relative z-10 grid size-8 shrink-0 place-items-center self-start rounded-full border font-display text-sm font-semibold duration-500 hover:scale-110 sm:size-10",
        EASE,
        shown ? "opacity-100" : "scale-50 opacity-0",
        state === "upcoming"
          ? "border-border bg-card text-muted-foreground"
          : "border-transparent bg-brand-gradient text-brand-fg",
        state === "active" && "animate-pulse-ring scale-110",
        className,
      )}
    >
      {state === "done" ? <Check key="done" className="size-4 animate-pop sm:size-5" /> : index + 1}
    </button>
  );
}

/** A small bar that sticks under the header and says how far through a walkthrough you are. */
export function ProgressPill({ text, done, total }: { text: string; done: number; total: number }) {
  return (
    <div className="sticky top-20 z-20 mb-8 flex justify-center">
      <p role="status" className="glass flex items-center gap-3 rounded-full px-4 py-2 text-xs font-medium shadow-card">
        <span className="tabular-nums">{text}</span>
        <span aria-hidden className="h-1.5 w-28 overflow-hidden rounded-full bg-muted sm:w-40">
          <span
            className="block h-full rounded-full bg-brand-gradient transition-[width] duration-500 ease-out motion-reduce:transition-none"
            style={{ width: `${(Math.min(Math.max(done, 0), total) / total) * 100}%` }}
          />
        </span>
      </p>
    </div>
  );
}

function GuideStep({
  step,
  index,
  state,
  onSelect,
}: {
  step: LandingContent["guide"][number];
  index: number;
  state: StepState;
  onSelect: () => void;
}) {
  const [ref, shown] = useInView<HTMLLIElement>();
  // Steps arrive from alternating sides on wide screens, and from below on narrow ones.
  const hidden =
    index % 2 === 0
      ? "translate-y-10 scale-[0.97] opacity-0 lg:-translate-x-14 lg:translate-y-0"
      : "translate-y-10 scale-[0.97] opacity-0 lg:translate-x-14 lg:translate-y-0";
  return (
    <li ref={ref} data-step className="relative flex gap-3 sm:gap-5">
      <TimelineDot
        index={index}
        state={state}
        shown={shown}
        label={`Go to step ${index + 1}: ${step.title}`}
        onSelect={onSelect}
      />
      <div
        className={cn(
          "min-w-0 flex-1 duration-700 delay-100",
          EASE,
          shown ? "translate-x-0 translate-y-0 scale-100 opacity-100" : hidden,
        )}
      >
        <div
          className={cn(
            card,
            "group p-5 spotlight transition-[border-color,box-shadow] duration-500",
            state === "active"
              ? "border-brand-1/60 shadow-[0_18px_44px_-22px_color-mix(in_srgb,var(--brand-2)_70%,transparent)]"
              : "hover:border-brand-1/45",
          )}
        >
          <div className="flex items-start gap-4">
            <span
              className={cn(
                iconBox,
                "hidden duration-700 sm:grid",
                shown ? "rotate-0" : "-rotate-90 scale-50",
                state === "active" && "bg-brand-gradient text-brand-fg",
              )}
            >
              <step.icon className="size-6" />
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-lg font-semibold">{step.title}</h3>
              <p className="mb-3 text-sm text-muted-foreground">{step.text}</p>
              <Points items={step.points} shown={shown} />
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

/**
 * The numbered walkthrough. Each step builds in as it scrolls into view, a line fills down the
 * dots as you read, the step in the middle of the screen is highlighted, and a dot jumps to its step.
 */
export function Guide({ steps }: { steps: LandingContent["guide"] }) {
  const { list, track, fill, current, goTo, stateOf } = useScrollTimeline();
  const reached = Math.min(Math.max(current + 1, 1), steps.length);

  return (
    <div>
      <ProgressPill text={`Step ${reached} of ${steps.length}`} done={current + 1} total={steps.length} />
      <ol ref={list} className="relative space-y-4">
        <TimelineTrack track={track} fill={fill} className="left-4 sm:left-5" />
        {steps.map((step, i) => (
          <GuideStep key={step.title} step={step} index={i} state={stateOf(i)} onSelect={() => goTo(i)} />
        ))}
      </ol>
    </div>
  );
}

export function RoleCards({ roles }: { roles: NonNullable<LandingContent["roles"]> }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {roles.map((role) => (
        <div key={role.title} className={cn(card, "group p-6 reveal spotlight sm:p-8")}>
          <span className={cn(iconBox, "mb-5")}>
            <role.icon className="size-6" />
          </span>
          <h3 className="font-display text-xl font-semibold">{role.title}</h3>
          <p className="mb-5 mt-1 text-sm text-muted-foreground">{role.text}</p>
          <Points items={role.points} />
        </div>
      ))}
    </div>
  );
}

export function Faq({ items }: { items: LandingContent["faq"] }) {
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <details key={item.q} name="faq" className={cn("group transition-colors reveal open:border-brand-1/50", card)}>
          <summary className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl p-5 font-medium">
            {item.q}
            <Plus className="size-5 shrink-0 text-brand-ink transition-transform duration-300 group-open:rotate-45" />
          </summary>
          <p className="px-5 pb-5 text-sm text-muted-foreground">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
