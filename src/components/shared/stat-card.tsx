import { ChevronRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";
import type { Tone } from "./status-badge";

/** Only states that need a look are coloured; the rest stays quiet. */
const ICON_TONE: Record<Tone, string> = {
  neutral: "text-muted-foreground",
  brand: "text-muted-foreground",
  success: "text-muted-foreground",
  warning: "text-warning",
  danger: "text-destructive",
};

/** Figures that belong together, side by side in one panel. They wrap by themselves on narrow screens. */
export function StatStrip({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "flex flex-wrap gap-px overflow-hidden rounded-xl border bg-border *:min-w-0 *:flex-1 *:basis-36 lg:*:basis-44",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** One figure in a `StatStrip`; a link with `href`, a button with `onClick`, otherwise plain. */
export function StatCard({
  href,
  onClick,
  icon: Icon,
  label,
  value,
  hint,
  tone = "neutral",
}: {
  href?: string;
  onClick?: () => void;
  icon: LucideIcon;
  label: string;
  /** Null while it loads. */
  value: string | null;
  hint?: string | null;
  tone?: Tone;
}) {
  const interactive = Boolean(href || onClick);
  const content = (
    <>
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icon aria-hidden className={cn("size-4 shrink-0", ICON_TONE[tone])} />
        <span className="truncate">{label}</span>
        {interactive && (
          <ChevronRight
            aria-hidden
            className="ml-auto size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
          />
        )}
      </span>
      {value === null ? (
        <Skeleton className="mt-2 h-7 w-28 sm:h-8" />
      ) : (
        <span
          title={value}
          className="mt-2 block truncate text-xl font-semibold tracking-tight tabular-nums sm:text-2xl"
        >
          {value}
        </span>
      )}
      {value === null || hint === null ? (
        <Skeleton className="mt-1 h-4 w-32 max-w-full" />
      ) : (
        hint && <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>
      )}
    </>
  );

  const cell = "block bg-card p-4 text-left sm:p-5";
  const action = cn(
    cell,
    "group outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset",
  );
  if (href)
    return (
      <Link href={href} className={action}>
        {content}
      </Link>
    );
  if (onClick)
    return (
      <button type="button" onClick={onClick} className={action}>
        {content}
      </button>
    );
  return <div className={cell}>{content}</div>;
}
