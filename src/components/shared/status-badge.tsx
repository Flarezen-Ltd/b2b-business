import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";
import { titleCase } from "@/lib/utils/format";

const tones = {
  neutral: "border-border bg-muted text-muted-foreground",
  brand: "border-primary/20 bg-primary/10 text-brand-ink",
  success: "border-success/25 bg-success/10 text-success",
  warning: "border-warning/30 bg-warning/10 text-warning",
  danger: "border-destructive/25 bg-destructive/10 text-destructive",
} as const;

export type Tone = keyof typeof tones;

const STATUS_TONE: Record<string, Tone> = {
  active: "success",
  approved: "success",
  verified: "success",
  completed: "success",
  unpaid: "warning",
  pending: "warning",
  documents: "warning",
  provisioning: "brand",
  review: "brand",
  rejected: "danger",
  suspended: "danger",
  failed: "danger",
  cancelled: "neutral",
};

export function ToneBadge({
  tone = "neutral",
  dot,
  className,
  children,
}: {
  tone?: Tone;
  dot?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Badge variant="outline" className={cn(tones[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </Badge>
  );
}

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return (
    <ToneBadge tone={STATUS_TONE[status] ?? "neutral"} dot>
      {label ?? titleCase(status)}
    </ToneBadge>
  );
}
