"use client";

/* eslint-disable @next/next/no-img-element -- blob: previews and API-hosted pictures */
import { useState } from "react";
import { cn } from "@/lib/utils/cn";
import { initials, resolveAsset } from "@/lib/utils/format";

/** Profile picture, falling back to initials when there is none or it fails to load. */
export function Avatar({ src, name, className }: { src?: string | null; name: string; className?: string }) {
  const [broken, setBroken] = useState<string | null>(null);
  const url = src?.startsWith("blob:") ? src : resolveAsset(src);
  const base = cn("shrink-0 rounded-lg", className);

  if (url && url !== broken)
    return <img src={url} alt="" className={cn(base, "object-cover")} onError={() => setBroken(url)} />;

  return (
    <span aria-hidden className={cn(base, "grid place-items-center bg-brand-gradient font-bold text-brand-fg")}>
      {initials(name)}
    </span>
  );
}
