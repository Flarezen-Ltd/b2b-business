"use client";

import { ArrowRight, Package } from "lucide-react";
import Link from "next/link";
import { useCatalog } from "./queries";

/** Reminds a newly approved reseller that customers see nothing until a package is on sale. */
export function PackagesPrompt() {
  const catalog = useCatalog();
  if (!catalog.data?.length || catalog.data.some((p) => p.mine?.is_enabled)) return null;
  return (
    <Link
      href="/provider/packages"
      className="group mb-6 flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 transition-colors hover:bg-primary/10"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
        <Package className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">Choose the packages you want to sell</span>
        <span className="block text-xs text-muted-foreground">Your customers see no plans until you add one.</span>
      </span>
      <ArrowRight className="size-4 shrink-0 text-primary" />
    </Link>
  );
}
