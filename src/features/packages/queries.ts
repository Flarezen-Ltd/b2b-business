"use client";

import { useQuery } from "@tanstack/react-query";
import { packageApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/api/keys";

/** Deposits are approved by someone else, so wallet data is re-read while it is on screen. */
const WALLET_FRESHNESS = { staleTime: 10_000, refetchInterval: 30_000, refetchOnWindowFocus: true } as const;
// Re-read on every visit: costs move with the discount, and list prices can change.
const PACKAGE_FRESHNESS = { staleTime: 0, refetchOnWindowFocus: true } as const;

export const useDiscount = (enabled = true) =>
  useQuery({ queryKey: qk.discount, queryFn: packageApi.discount, enabled, ...WALLET_FRESHNESS });

export const useCatalog = (enabled = true) =>
  useQuery({ queryKey: qk.catalog, queryFn: () => packageApi.catalog(), enabled, ...PACKAGE_FRESHNESS });

export const useOfferedPackages = () =>
  useQuery({ queryKey: qk.offered, queryFn: () => packageApi.offered(), ...PACKAGE_FRESHNESS });
