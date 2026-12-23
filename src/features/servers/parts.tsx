"use client";

/* eslint-disable @next/next/no-img-element -- OS logos come from the provider's CDN */
import { AlertTriangle, Ban, Check, Loader2, PauseCircle, Server, X } from "lucide-react";
import { useState } from "react";
import { ToneBadge, type Tone } from "@/components/shared/status-badge";
import { cn } from "@/lib/utils/cn";
import { resolveAsset, titleCase } from "@/lib/utils/format";
import type { CustomerVm, ServerStatus, VirtualMachine } from "@/types/api";

interface StatusInfo {
  label: string;
  tone: Tone;
  /** What the customer is told while it is in this state. */
  text: string;
}

const STATUS: Record<ServerStatus, StatusInfo> = {
  unpaid: {
    label: "Waiting for payment",
    tone: "warning",
    text: "This order is waiting for payment. Nothing has been charged yet.",
  },
  pending: { label: "Queued", tone: "warning", text: "Your order is in the queue and will start in a moment." },
  provisioning: {
    label: "Setting up",
    tone: "brand",
    text: "We are building your server. This usually takes a few minutes.",
  },
  active: { label: "Running", tone: "success", text: "Your server is running." },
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

/** The API can gain a status before this app does, so an unknown one shows its name instead of crashing. */
export const statusInfo = (status: ServerStatus): StatusInfo =>
  STATUS[status] ?? { label: titleCase(status), tone: "neutral", text: "" };

export const isSettingUp = (status: ServerStatus) => status === "pending" || status === "provisioning";

/** The status as a badge, with a live indicator for the states that are still moving. */
export function ServerStatusBadge({ status }: { status: ServerStatus }) {
  const info = statusInfo(status);
  return (
    <ToneBadge tone={info.tone}>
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
    </ToneBadge>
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
    <span className={cn("grid shrink-0 place-items-center rounded-xl border bg-muted/60", className ?? "size-11")}>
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
        <Server className="size-1/2 text-muted-foreground" aria-hidden />
      )}
    </span>
  );
}

const STEPS = [
  { label: "Order placed", at: "pending" },
  { label: "Building", at: "provisioning" },
  { label: "Running", at: "active" },
] as const;

/** Queued → building → running, with the current step pulsing. */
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
                  now && !bad && "border-primary bg-primary/12 text-brand-ink",
                  bad && "border-destructive bg-destructive text-white",
                  !complete && !now && "border-border text-muted-foreground",
                )}
              >
                {complete ? (
                  <Check className="size-4" />
                ) : bad ? (
                  <X className="size-4" />
                ) : now ? (
                  <>
                    <span className="absolute inset-0 rounded-full motion-reduce:animate-none" />
                    <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" />
                  </>
                ) : (
                  i + 1
                )}
              </span>
              <span
                className={cn("text-xs font-medium", complete || now ? "text-foreground" : "text-muted-foreground")}
              >
                {step.label}
              </span>
            </span>
            {i < STEPS.length - 1 && (
              <span aria-hidden className="relative mx-2 -mt-5 h-0.5 flex-1 overflow-hidden rounded-full bg-border">
                <span
                  className={cn(
                    "absolute inset-y-0 left-0 rounded-full bg-success transition-[width] duration-700 ease-out",
                    i < current || done ? "w-full" : "w-0",
                  )}
                />
                {now && !failed && (
                  <span className="absolute inset-y-0 left-0 w-1/3 bg-primary opacity-70 motion-reduce:animate-none" />
                )}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

const DAY = 86_400_000;

/** Whole calendar days from today; negative once the date has passed. */
export function daysUntil(iso: string, now = Date.now()): number {
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.round((startOfDay(new Date(iso)) - startOfDay(new Date(now))) / DAY);
}

/** "today", "tomorrow", "in 12 days" or "3 days ago", measured in calendar days. */
export function dueIn(iso: string): string {
  const days = daysUntil(iso);
  if (Number.isNaN(days)) return "—";
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days === -1) return "yesterday";
  return days > 0 ? `in ${days} days` : `${-days} days ago`;
}

/** What happens at the due date, in a few words. Without auto-renew the server is suspended then, not renewed. */
export function renewalNote(server: VirtualMachine | CustomerVm): { text: string; warn?: boolean } | null {
  if (server.status === "failed") return null;
  if (server.status === "cancelled" || ("suspended_by_owner" in server && server.suspended_by_owner))
    return { text: "Will not renew" };
  if (server.status === "unpaid") return { text: "Starts once paid" };
  if (isSettingUp(server.status)) return { text: "Billing starts now" };
  if (server.status === "suspended")
    return daysUntil(server.next_due_at) > 0 ? null : { text: `Was due ${dueIn(server.next_due_at)}` };
  return server.auto_renew
    ? { text: `Renews ${dueIn(server.next_due_at)}` }
    : { text: `Suspends ${dueIn(server.next_due_at)}`, warn: true };
}
