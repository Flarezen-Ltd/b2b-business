import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { titleCase } from "@/lib/utils/format";

const tones = {
  neutral: "bg-surface-2 text-muted border-line",
  brand: "bg-brand-1/10 text-brand-ink border-brand-1/25",
  success: "bg-success/10 text-success border-success/25",
  warning: "bg-warning/10 text-warning border-warning/25",
  danger: "bg-danger/10 text-danger border-danger/25",
} as const;

export type Tone = keyof typeof tones;

const STATUS_TONE: Record<string, Tone> = {
  active: "success",
  approved: "success",
  verified: "success",
  pending: "warning",
  review: "brand",
  documents: "warning",
  rejected: "danger",
  suspended: "danger",
  completed: "success",
  failed: "danger",
  cancelled: "neutral",
};

export function Badge({
  tone = "neutral",
  children,
  dot,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return (
    <Badge tone={STATUS_TONE[status] ?? "neutral"} dot>
      {label ?? titleCase(status)}
    </Badge>
  );
}
