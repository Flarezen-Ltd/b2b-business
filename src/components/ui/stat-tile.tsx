import { ArrowUpRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils/cn";
import type { Tone } from "./badge";

const ICON_TONE: Record<Tone, string> = {
  neutral: "bg-surface-2 text-muted",
  brand: "bg-brand-1/12 text-brand-ink",
  success: "bg-success/12 text-success",
  warning: "bg-warning/12 text-warning",
  danger: "bg-danger/12 text-danger",
};

/** A clickable summary of one thing: a link with `href`, otherwise a button. */
export function StatTile({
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
  value: string;
  hint: string;
  tone?: Tone;
}) {
  const className =
    "group flex min-w-0 flex-col rounded-2xl border border-line bg-surface p-5 text-left shadow-card spotlight lift";
  const content = (
    <>
      <span className="flex items-start justify-between gap-3">
        <span
          className={cn(
            "grid size-11 place-items-center rounded-xl transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110",
            ICON_TONE[tone],
          )}
        >
          <Icon className="size-5" />
        </span>
        <ArrowUpRight className="size-4 text-muted opacity-0 transition-all group-hover:opacity-100 group-focus-visible:opacity-100" />
      </span>
      <span className="mt-4 text-xs font-medium uppercase tracking-wide text-muted">{label}</span>
      <span className="mt-1 truncate font-display text-xl font-semibold">{value}</span>
      <span className="mt-0.5 truncate text-xs text-muted">{hint}</span>
    </>
  );

  return href ? (
    <Link href={href} className={className}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={className}>
      {content}
    </button>
  );
}
