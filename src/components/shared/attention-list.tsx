import { ChevronRight, CircleCheck, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils/cn";

export interface AttentionItem {
  icon: LucideIcon;
  title: string;
  text: string;
  href: string;
  /** Something is already off, as opposed to about to be. */
  urgent?: boolean;
}

/** What the person has to act on, most urgent first. */
export function AttentionList({ items }: { items: AttentionItem[] }) {
  if (!items.length) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <CircleCheck aria-hidden className="size-4 shrink-0 text-success" /> Nothing needs you right now.
      </p>
    );
  }
  return (
    <section aria-labelledby="attention-heading" className="overflow-hidden rounded-xl border bg-card">
      <h2 id="attention-heading" className="border-b px-4 py-3 text-sm font-semibold sm:px-5">
        Needs you
      </h2>
      <ul className="divide-y">
        {[...items]
          .sort((a, b) => Number(b.urgent ?? false) - Number(a.urgent ?? false))
          .map((item) => (
            <li key={item.title}>
              <Link
                href={item.href}
                className="group flex items-center gap-3 px-4 py-3 outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset sm:px-5"
              >
                <item.icon
                  aria-hidden
                  className={cn("size-5 shrink-0", item.urgent ? "text-destructive" : "text-warning")}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{item.title}</span>
                  <span className="block text-sm text-muted-foreground">{item.text}</span>
                </span>
                <ChevronRight
                  aria-hidden
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            </li>
          ))}
      </ul>
    </section>
  );
}
