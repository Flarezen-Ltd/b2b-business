"use client";

import { ArrowRight, Package } from "lucide-react";
import Link from "next/link";
import { useCatalog } from "@/hooks/queries";

/** Reminds a newly approved reseller that customers see nothing until a package is on sale. */
export function PackagesPrompt() {
  const catalog = useCatalog();
  if (!catalog.data?.length || catalog.data.some((p) => p.mine?.is_enabled)) return null;
  return (
    <Link
      href="/provider/packages"
      className="group mb-5 flex animate-fade-up items-center gap-3 rounded-2xl border border-brand-1/40 bg-brand-1/8 p-4 spotlight lift"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-gradient text-brand-fg">
        <Package className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">Choose the packages you want to sell</span>
        <span className="block text-xs text-muted">Your customers see no plans until you add one.</span>
      </span>
      <ArrowRight className="size-4 shrink-0 text-brand-ink" />
    </Link>
  );
}
