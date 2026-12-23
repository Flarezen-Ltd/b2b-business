"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils/cn";
import { initials, resolveAsset } from "@/lib/utils/format";

/** Profile picture, falling back to initials when there is none or it fails to load. */
export function UserAvatar({ src, name, className }: { src?: string | null; name: string; className?: string }) {
  const url = src?.startsWith("blob:") ? src : resolveAsset(src);
  return (
    <Avatar className={cn("rounded-lg", className)}>
      {url && <AvatarImage src={url} alt="" className="object-cover" />}
      <AvatarFallback className="rounded-lg bg-primary/10 font-semibold text-brand-ink">
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
