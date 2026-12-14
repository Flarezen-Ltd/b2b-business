"use client";

import { createContext, use, type ReactNode } from "react";
import type { SiteContext } from "@/types/api";

const Brand = createContext<SiteContext | null>(null);

export function BrandProvider({ site, children }: { site: SiteContext; children: ReactNode }) {
  return <Brand value={site}>{children}</Brand>;
}

export function useBrand(): SiteContext {
  const site = use(Brand);
  if (!site) throw new Error("useBrand must be used inside <BrandProvider>");
  return site;
}
