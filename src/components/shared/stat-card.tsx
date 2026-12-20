import { ChevronRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StaggerItem } from "./motion";
import { cn } from "@/lib/utils/cn";
import type { Tone } from "./status-badge";

const ICON_TONE: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground",
  brand: "bg-primary/10 text-primary",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  danger: "bg-destructive/10 text-destructive",
};

/** A summary of one thing; a link with `href`, a button with `onClick`, otherwise plain. */
export function StatCard({
  href,
  onClick,
  icon: Icon,
  label,
  value,
  hint,
  tone = "brand",
}: {
  href?: string;
  onClick?: () => void;
  icon: LucideIcon;
  label: string;
  /** Null while it loads. */
  value: string | null;
  hint?: string;
  tone?: Tone;
}) {
  const interactive = Boolean(href || onClick);
  // "1 running": the count stands out, the words after it read as its label.
  const lead = value?.match(/^(\d[\d,.]*)(?:\s+(\D.*))?$/);
  const content = (
    <Card className={cn("h-full gap-3 p-5", interactive && "transition-colors group-hover:bg-accent/50")}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        <span className={cn("grid size-8 place-items-center rounded-md", ICON_TONE[tone])}>
          <Icon className="size-4" />
        </span>
      </div>
      <div className="min-w-0">
        {value === null ? (
          <Skeleton className="h-8 w-28" />
        ) : (
          <p title={value} className="flex min-w-0 items-baseline gap-1.5">
            {lead ? (
              <>
                <span className="text-3xl font-bold tracking-tight tabular-nums">{lead[1]}</span>
                {lead[2] && <span className="truncate text-sm font-medium text-muted-foreground">{lead[2]}</span>}
              </>
            ) : (
              <span className="truncate text-2xl font-semibold tracking-tight tabular-nums">{value}</span>
            )}
          </p>
        )}
        {hint && (
          <p className="mt-1 flex items-center gap-1 truncate text-xs text-muted-foreground">
            {hint}
            {interactive && <ChevronRight className="size-3 opacity-0 transition-opacity group-hover:opacity-100" />}
          </p>
        )}
      </div>
    </Card>
  );

  const wrap =
    "group block h-full min-w-0 rounded-xl text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";
  return (
    <StaggerItem className="h-full min-w-0" whileHover={interactive ? { y: -2 } : undefined}>
      {href ? (
        <Link href={href} className={wrap}>
          {content}
        </Link>
      ) : onClick ? (
        <button type="button" onClick={onClick} className={cn(wrap, "w-full")}>
          {content}
        </button>
      ) : (
        content
      )}
    </StaggerItem>
  );
}
