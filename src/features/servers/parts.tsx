"use client";

/* eslint-disable @next/next/no-img-element -- OS logos come from the provider's CDN */
import { AlertTriangle, Ban, Check, Cpu, HardDrive, Loader2, MemoryStick, PauseCircle, Server, X } from "lucide-react";
import { useState } from "react";
import { Badge, type Tone } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";
import { resolveAsset } from "@/lib/utils/format";
import type { ServerStatus, VirtualMachine } from "@/types/api";

interface StatusInfo {
  label: string;
  tone: Tone;
  /** What the customer is told while it is in this state. */
  text: string;
}

export const STATUS: Record<ServerStatus, StatusInfo> = {
  pending: { label: "Queued", tone: "warning", text: "Your order is in the queue and will start in a moment." },
  provisioning: {
    label: "Setting up",
    tone: "brand",
    text: "We are building your server. This usually takes a few minutes.",
  },
  active: { label: "Running", tone: "success", text: "Your server is online." },
  suspended: {
    label: "Suspended",
    tone: "danger",
    text: "Your wallet did not cover the renewal. Add funds to bring it back.",
  },
  failed: { label: "Failed", tone: "danger", text: "We could not set this server up. Please contact support." },
  cancelled: {
    label: "Cancelled",
    tone: "neutral",
    text: "This server was cancelled. It is switched off and will not renew.",
  },
};

export const isSettingUp = (status: ServerStatus) => status === "pending" || status === "provisioning";

/** The status as a badge, with a live indicator for the states that are still moving. */
export function ServerStatusBadge({ status }: { status: ServerStatus }) {
  const info = STATUS[status] ?? { label: status, tone: "neutral" as Tone };
  return (
    <Badge tone={info.tone}>
      {status === "active" ? (
        <span className="relative flex size-2" aria-hidden>
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-current opacity-60 motion-reduce:animate-none" />
          <span className="relative inline-flex size-2 rounded-full bg-current" />
        </span>
      ) : isSettingUp(status) ? (
        <Loader2 className="size-3 animate-spin motion-reduce:animate-none" aria-hidden />
      ) : status === "suspended" ? (
        <PauseCircle className="size-3" aria-hidden />
      ) : status === "failed" ? (
        <AlertTriangle className="size-3" aria-hidden />
      ) : status === "cancelled" ? (
        <Ban className="size-3" aria-hidden />
      ) : (
        <span className="size-1.5 rounded-full bg-current" aria-hidden />
      )}
      {info.label}
    </Badge>
  );
}

/** An operating system's logo, or a server icon when it has none or fails to load. */
export function OsIcon({
  src,
  label,
  className,
}: {
  src: string | null | undefined;
  label?: string | null;
  className?: string;
}) {
  const url = resolveAsset(src);
  const [failed, setFailed] = useState<string | null>(null);
  const ok = url && failed !== url;
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-xl border border-line bg-surface-2/60",
        className ?? "size-11",
      )}
    >
      {ok ? (
        <img
          src={url}
          alt={label ? `${label} logo` : ""}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(url)}
          className="size-3/5 object-contain"
        />
      ) : (
        <Server className="size-1/2 text-muted" aria-hidden />
      )}
    </span>
  );
}

const STEPS = [
  { label: "Order placed", at: "pending" },
  { label: "Building", at: "provisioning" },
  { label: "Online", at: "active" },
] as const;

/** Queued → building → online, with the current step pulsing. */
export function BuildProgress({ status, className }: { status: ServerStatus; className?: string }) {
  const failed = status === "failed";
  // A suspended server was running once, so every step is behind it.
  const current = status === "pending" ? 0 : status === "provisioning" ? 1 : failed ? 1 : 2;
  const done = status === "active" || status === "suspended" || status === "cancelled";

  return (
    <ol className={cn("flex items-center", className)} aria-label="Setup progress">
      {STEPS.map((step, i) => {
        const complete = done || i < current;
        const now = !done && i === current;
        const bad = failed && now;
        return (
          <li key={step.at} className={cn("flex items-center", i < STEPS.length - 1 && "flex-1")}>
            <span aria-current={now ? "step" : undefined} className="flex flex-col items-center gap-1.5 text-center">
              <span
                className={cn(
                  "relative grid size-7 place-items-center rounded-full border-2 text-xs font-semibold transition-colors duration-500",
                  complete && "border-success bg-success text-white",
                  now && !bad && "border-brand-1 bg-brand-1/12 text-brand-ink",
                  bad && "border-danger bg-danger text-white",
                  !complete && !now && "border-line text-muted",
                )}
              >
                {complete ? (
                  <Check className="size-4 animate-pop" />
                ) : bad ? (
                  <X className="size-4 animate-pop" />
                ) : now ? (
                  <>
                    <span className="absolute inset-0 animate-pulse-ring rounded-full motion-reduce:animate-none" />
                    <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" />
                  </>
                ) : (
                  i + 1
                )}
              </span>
              <span className={cn("text-[11px] font-medium", complete || now ? "text-fg" : "text-muted")}>
                {step.label}
              </span>
            </span>
            {i < STEPS.length - 1 && (
              <span aria-hidden className="relative mx-2 -mt-5 h-0.5 flex-1 overflow-hidden rounded-full bg-line">
                <span
                  className={cn(
                    "absolute inset-y-0 left-0 rounded-full bg-success transition-[width] duration-700 ease-out",
                    i < current || done ? "w-full" : "w-0",
                  )}
                />
                {now && !failed && (
                  <span className="absolute inset-y-0 left-0 w-1/3 animate-shimmer bg-brand-gradient opacity-70 motion-reduce:animate-none" />
                )}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function SpecChips({ server }: { server: VirtualMachine }) {
  const specs = [
    { icon: Cpu, text: `${server.vcpu} vCPU` },
    { icon: MemoryStick, text: `${server.memory_gb} GB` },
    { icon: HardDrive, text: `${server.storage_gb} GB` },
  ];
  return (
    <ul className="flex flex-wrap gap-1.5">
      {specs.map(({ icon: Icon, text }) => (
        <li
          key={text}
          className="inline-flex items-center gap-1.5 rounded-lg bg-surface-2/70 px-2 py-1 text-xs font-medium text-muted"
        >
          <Icon className="size-3.5" aria-hidden />
          {text}
        </li>
      ))}
    </ul>
  );
}

const DAY = 86_400_000;

/** "today", "tomorrow", "in 12 days" or "3 days ago", measured in calendar days. */
export function dueIn(iso: string, now = Date.now()): string {
  const due = new Date(iso);
  if (Number.isNaN(due.getTime())) return "—";
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(due) - startOfDay(new Date(now))) / DAY);
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days === -1) return "yesterday";
  return days > 0 ? `in ${days} days` : `${-days} days ago`;
}
