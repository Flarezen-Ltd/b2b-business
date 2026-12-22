"use client";

import { Check, Globe2, LayoutDashboard, Lock, UserCog } from "lucide-react";
import { useEffect, useState } from "react";
import { contrastOn } from "@/lib/utils/format";

const COLOURS = ["#0066ff", "#7c3aed", "#db2777", "#ea580c", "#059669"];

/**
 * An illustration of a whitelabel portal that visitors can rename and recolour. It cycles through
 * the colours by itself until someone picks one.
 */
export function BrandDemo() {
  const [name, setName] = useState("");
  const [colour, setColour] = useState(COLOURS[0]);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (touched || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      setColour((c) => COLOURS[(COLOURS.indexOf(c) + 1) % COLOURS.length]);
    }, 2800);
    return () => clearInterval(timer);
  }, [touched]);

  const shown = name.trim() || "Your brand";
  const slug = shown.toLowerCase().replace(/[^a-z0-9]+/g, "") || "yourbrand";
  const fill = { background: colour, color: contrastOn(colour) };
  const tint = { background: `color-mix(in srgb, ${colour} 14%, transparent)` };
  const fade = "transition-colors duration-700";

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-5 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-5">
        <input
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setTouched(true);
          }}
          maxLength={24}
          aria-label="Try your brand name"
          placeholder="Type your brand name…"
          className="h-11 w-full max-w-64 rounded-xl border border-border bg-card px-4 text-sm shadow-card transition-colors placeholder:text-muted-foreground focus:border-brand-1"
        />
        <div role="group" aria-label="Try a brand colour" className="flex gap-2.5">
          {COLOURS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Use ${c}`}
              aria-pressed={c === colour}
              onClick={() => {
                setColour(c);
                setTouched(true);
              }}
              className="grid size-8 place-items-center rounded-full text-white ring-offset-2 ring-offset-background transition-transform hover:scale-125 aria-pressed:scale-110 aria-pressed:ring-2 aria-pressed:ring-foreground/40"
              style={{ background: c }}
            >
              {c === colour && <Check className="size-4 animate-pop" aria-hidden />}
            </button>
          ))}
        </div>
      </div>

      <div
        role="img"
        aria-label={`Preview of a customer portal branded as ${shown}`}
        className="overflow-hidden rounded-2xl border border-border bg-card text-left shadow-[0_40px_80px_-32px_rgb(0_80_200/0.45)]"
      >
        <div className="flex items-center gap-2 border-b border-border bg-muted/70 px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-rose-400" />
          <span className="size-2.5 rounded-full bg-amber-400" />
          <span className="size-2.5 rounded-full bg-emerald-400" />
          <span className="mx-auto flex min-w-0 items-center gap-1.5 rounded-lg bg-card px-4 py-1 text-xs text-muted-foreground">
            <Lock className="size-3 shrink-0" />
            <span className="truncate">dash.{slug}.com</span>
          </span>
        </div>
        <div className="flex h-[22rem] sm:h-96">
          <div className="hidden w-48 shrink-0 space-y-1.5 border-r border-border p-3 sm:block">
            <div className="mb-4 flex items-center gap-2">
              <span
                className={`grid size-8 shrink-0 place-items-center rounded-lg text-sm font-bold ${fade}`}
                style={fill}
              >
                {shown.charAt(0).toUpperCase()}
              </span>
              <span className="truncate font-display text-sm font-semibold">{shown}</span>
            </div>
            <span className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium ${fade}`} style={tint}>
              <LayoutDashboard className="size-3.5" /> Dashboard
            </span>
            <span className="flex items-center gap-2 px-2.5 py-2 text-xs text-muted-foreground">
              <UserCog className="size-3.5" /> Account
            </span>
          </div>
          <div className="min-w-0 flex-1 space-y-3 bg-background p-4 sm:p-5">
            <div className={`rounded-xl p-4 sm:p-5 ${fade}`} style={fill}>
              <p className="truncate font-display text-lg font-semibold">Welcome to {shown}</p>
              <p className="text-xs opacity-80">Your account, all in one place.</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[UserCog, Lock, Globe2].map((Icon, i) => (
                <div key={i} className="rounded-xl border border-border bg-card p-3">
                  <span className={`grid size-8 place-items-center rounded-lg ${fade}`} style={tint}>
                    <Icon className="size-4" />
                  </span>
                  <span className="mt-3 block h-2 w-3/4 rounded-full bg-muted" />
                  <span className="mt-2 block h-2 w-1/2 rounded-full bg-muted" />
                </div>
              ))}
            </div>
            <div className="space-y-2 rounded-xl border border-border bg-card p-4">
              <span className="block h-2 w-2/3 rounded-full bg-muted" />
              <span className="block h-2 w-full rounded-full bg-muted" />
              <span className={`mt-3 block h-7 w-24 rounded-lg ${fade}`} style={fill} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
