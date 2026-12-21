"use client";

import { useRef, type ReactNode, type SyntheticEvent } from "react";
import { cn } from "@/lib/utils/cn";

/** Height of the app header, which the toolbar stops under. */
const HEADER = 56;

/**
 * A list's search and filters. It stays under the header while the list scrolls, and after a change
 * made there the new results start from their top. Its parent must not use `overflow-hidden`
 * (use `overflow-clip`), or it cannot stick.
 */
export function StickyToolbar({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  const showTop = () =>
    requestAnimationFrame(() => {
      const list = ref.current?.parentElement;
      if (list && list.getBoundingClientRect().top < HEADER) list.scrollIntoView({ block: "start" });
    });
  const onClick = (e: SyntheticEvent) => {
    if ((e.target as Element).closest('[role="tab"], [data-slot="toggle-group-item"]')) showTop();
  };

  return (
    <div
      ref={ref}
      onClick={onClick}
      onInput={showTop}
      className={cn(
        // Short screens (a phone held sideways) keep the space for the list instead.
        "z-[15] border-b border-border bg-card [@media(min-height:500px)]:sticky [@media(min-height:500px)]:top-14",
        // On phones each filter group is one swipeable line, so the bar stays short.
        "max-sm:[&_[data-slot=toggle-group]]:max-w-full max-sm:[&_[data-slot=toggle-group]]:flex-nowrap max-sm:[&_[data-slot=toggle-group]]:overflow-x-auto",
        className,
      )}
    >
      {children}
    </div>
  );
}
