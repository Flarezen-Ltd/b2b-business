"use client";

/* eslint-disable @next/next/no-img-element -- fixed screenshots from /public, already compressed */
import { ChevronsDown, Lock } from "lucide-react";
import { useEffect, useRef, type PointerEvent } from "react";
import { cn } from "@/lib/utils/cn";
import {
  EASE,
  Points,
  ProgressPill,
  TimelineDot,
  TimelineTrack,
  useInView,
  useScrollTimeline,
  type StepState,
} from "./sections";
import { TOUR, type TourGroupId, type TourSlide } from "./tour-content";

const INTRO: Record<TourGroupId, { eyebrow: string; title: string; text: string }> = {
  console: {
    eyebrow: "Reseller console",
    title: "Everything you run, one page at a time",
    text: "From verifying your business to approving your customers' deposits.",
  },
  portal: {
    eyebrow: "Customer portal",
    title: "What you'll find inside",
    text: "Your plans, wallet and profile, behind one sign-in.",
  },
};

/**
 * One real screenshot in a browser frame. When it comes into view it scrolls itself down the page,
 * until the visitor scrolls it themselves. The frame leans towards the pointer.
 */
function Screen({ slide, shown, active }: { slide: TourSlide; shown: boolean; active: boolean }) {
  const scroller = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const glare = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    if (!shown) {
      el.scrollTop = 0;
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    let stopped = false;
    const events = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    const stop = () => {
      stopped = true;
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
    // Waits for the frame to finish arriving, then reads the page top to bottom.
    const timer = setTimeout(() => {
      const max = el.scrollHeight - el.clientHeight;
      if (max <= 0) return;
      const duration = Math.min(15_000, 5_000 + max * 6);
      const start = performance.now();
      const tick = (now: number) => {
        if (stopped) return;
        const p = Math.min((now - start) / duration, 1);
        el.scrollTop = (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2) * max;
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, 1300);
    for (const name of events) el.addEventListener(name, stop, { passive: true, once: true });
    return () => {
      stop();
      for (const name of events) el.removeEventListener(name, stop);
    };
  }, [shown]);

  const lean = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    if (frame.current) {
      frame.current.style.transform = `perspective(1400px) rotateY(${x * 4}deg) rotateX(${-y * 3}deg)`;
    }
    if (glare.current) {
      glare.current.style.background = `radial-gradient(480px circle at ${(x + 0.5) * 100}% ${(y + 0.5) * 100}%, rgb(255 255 255 / 0.10), transparent 60%)`;
      glare.current.style.opacity = "1";
    }
  };
  const level = () => {
    if (frame.current) frame.current.style.transform = "";
    if (glare.current) glare.current.style.opacity = "0";
  };

  return (
    <div className="relative isolate [perspective:1600px]">
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute -inset-x-6 -inset-y-8 -z-10 rounded-[3rem] bg-brand-gradient blur-3xl duration-700",
          EASE,
          active ? "opacity-40" : "opacity-15",
        )}
      />
      <div
        className={cn(
          "origin-top duration-1000 delay-150",
          EASE,
          shown
            ? "opacity-100 [transform:rotateX(0)_translateY(0)_scale(1)]"
            : "opacity-0 [transform:rotateX(14deg)_translateY(3rem)_scale(0.94)]",
        )}
      >
        <div
          ref={frame}
          onPointerMove={lean}
          onPointerLeave={level}
          className={cn(
            "group/frame relative overflow-hidden rounded-2xl border bg-card shadow-[0_40px_80px_-32px_rgb(0_80_200/0.5)] transition-[transform,border-color] duration-300 ease-out motion-reduce:transform-none",
            active ? "border-brand-1/50" : "border-border",
          )}
        >
          <div className="flex items-center gap-2 border-b border-border bg-muted/70 px-4 py-2.5">
            <span className="size-2.5 rounded-full bg-rose-400" />
            <span className="size-2.5 rounded-full bg-amber-400" />
            <span className="size-2.5 rounded-full bg-emerald-400" />
            <span className="mx-auto flex min-w-0 items-center gap-1.5 rounded-lg bg-card px-4 py-1 text-xs text-muted-foreground">
              <Lock className="size-3 shrink-0" />
              <span className="truncate">{slide.address}</span>
            </span>
            <span className="w-10" aria-hidden />
          </div>
          <div className="relative aspect-[16/10] bg-background">
            <div ref={scroller} className="absolute inset-0 overflow-y-auto overflow-x-hidden">
              <img
                src={`/screens/${slide.file}-light.webp`}
                width={1440}
                height={slide.height}
                alt={`Screenshot of the ${slide.title} page`}
                loading="lazy"
                decoding="async"
                className="block h-auto w-full dark:hidden"
              />
              <img
                src={`/screens/${slide.file}-dark.webp`}
                width={1440}
                height={slide.height}
                alt={`Screenshot of the ${slide.title} page`}
                loading="lazy"
                decoding="async"
                className="hidden h-auto w-full dark:block"
              />
            </div>
            <div
              ref={glare}
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300"
            />
            {slide.height > 900 && (
              <span
                aria-hidden
                className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center transition-opacity duration-300 group-hover/frame:opacity-0"
              >
                <span className="glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium shadow-card">
                  <ChevronsDown className="size-3.5 animate-bounce text-brand-ink" /> Scroll the screen
                </span>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function TourStep({
  slide,
  index,
  state,
  onSelect,
}: {
  slide: TourSlide;
  index: number;
  state: StepState;
  onSelect: () => void;
}) {
  const [ref, shown] = useInView<HTMLLIElement>();
  // The text and the screen swap sides on every other step, and each arrives from its own side.
  const flip = index % 2 === 1;
  return (
    <li ref={ref} data-step className="relative flex gap-3 sm:gap-5">
      <TimelineDot
        index={index}
        state={state}
        shown={shown}
        label={`Go to page ${index + 1}: ${slide.title}`}
        onSelect={onSelect}
      />
      <div
        className={cn(
          "grid min-w-0 flex-1 items-center gap-6 lg:gap-10",
          flip ? "lg:grid-cols-[minmax(0,1fr)_19rem]" : "lg:grid-cols-[19rem_minmax(0,1fr)]",
        )}
      >
        <div
          className={cn(
            "duration-700",
            EASE,
            flip && "lg:order-2",
            shown
              ? "translate-x-0 translate-y-0 opacity-100"
              : cn(
                  "translate-y-8 opacity-0",
                  flip ? "lg:translate-x-12 lg:translate-y-0" : "lg:-translate-x-12 lg:translate-y-0",
                ),
          )}
        >
          <span
            className={cn(
              "mb-4 grid size-12 place-items-center rounded-xl duration-700",
              EASE,
              state === "active" ? "bg-brand-gradient text-brand-fg" : "bg-brand-1/10 text-brand-ink",
              shown ? "rotate-0" : "-rotate-90 scale-50",
            )}
          >
            <slide.icon className="size-6" />
          </span>
          <h4 className="font-display text-2xl font-semibold tracking-tight">{slide.title}</h4>
          <p className="mb-4 mt-1.5 text-muted-foreground">{slide.text}</p>
          <Points items={slide.points} shown={shown} />
        </div>
        <div className={cn("min-w-0", flip && "lg:order-1")}>
          <Screen slide={slide} shown={shown} active={state === "active"} />
        </div>
      </div>
    </li>
  );
}

function TourGroup({ id }: { id: TourGroupId }) {
  const { label, slides } = TOUR[id];
  const intro = INTRO[id];
  const { list, track, fill, current, goTo, stateOf } = useScrollTimeline();
  const reached = Math.min(Math.max(current + 1, 1), slides.length);

  return (
    <div>
      <div className="mx-auto mb-10 max-w-2xl text-center reveal">
        <p className="mx-auto mb-4 w-fit rounded-full border border-brand-1/30 bg-brand-1/10 px-4 py-1.5 text-xs font-semibold text-brand-ink">
          {intro.eyebrow}
        </p>
        <h3 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">{intro.title}</h3>
        <p className="mt-3 text-muted-foreground">{intro.text}</p>
      </div>

      <ProgressPill text={`${label} · Page ${reached} of ${slides.length}`} done={current + 1} total={slides.length} />
      <ol ref={list} className="relative space-y-16 lg:space-y-24">
        <TimelineTrack track={track} fill={fill} className="left-4 sm:left-5" />
        {slides.map((slide, i) => (
          <TourStep key={slide.file} slide={slide} index={i} state={stateOf(i)} onSelect={() => goTo(i)} />
        ))}
      </ol>
    </div>
  );
}

/**
 * Real screenshots of every page of one app, as a scroll-driven walkthrough: the pages arrive one
 * by one as you read. The reseller landing shows the console and the customer portal, a customer portal's landing only its own.
 */
export function ProductTour({ groups }: { groups: TourGroupId[] }) {
  return (
    <div className="space-y-12">
      {groups.map((id) => (
        <TourGroup key={id} id={id} />
      ))}
      <p className="text-center text-xs text-muted-foreground">Screens show demo data.</p>
    </div>
  );
}
