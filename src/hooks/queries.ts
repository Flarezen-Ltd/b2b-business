"use client";

import { useQuery } from "@tanstack/react-query";
import { authApi, brandApi, companyApi, packageApi, serverApi, walletApi } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { qk } from "@/lib/api/keys";
import type { Role } from "@/lib/auth/roles";

export const useMe = (role: Role) =>
  useQuery({
    queryKey: qk.me(role),
    queryFn: () => authApi.me(role),
    staleTime: 60_000,
    retry: false,
  });

export const useCompany = (enabled = true) =>
  useQuery({
    queryKey: qk.company,
    queryFn: companyApi.get,
    enabled,
    // Pick up the reviewer's decision without a manual reload.
    refetchInterval: (query) => (query.state.data?.stage === "review" ? 30_000 : false),
  });

export const useDocuments = (enabled: boolean) =>
  useQuery({
    queryKey: qk.documents,
    queryFn: companyApi.documents,
    enabled,
    // File links are temporary signed URLs, so don't let them go stale.
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

export const useDocumentTypes = (enabled: boolean) =>
  useQuery({
    queryKey: qk.documentTypes,
    queryFn: companyApi.documentTypes,
    enabled,
    staleTime: 10 * 60_000,
  });

export const useBrandSettings = (enabled: boolean) => useQuery({ queryKey: qk.brand, queryFn: brandApi.get, enabled });

/** Deposits are approved by someone else, so wallet data is re-read while it is on screen. */
const WALLET_FRESHNESS = { staleTime: 10_000, refetchInterval: 30_000, refetchOnWindowFocus: true } as const;

export const useBalance = (role: Role, enabled = true) =>
  useQuery({ queryKey: qk.balance(role), queryFn: () => walletApi.balance(role), enabled, ...WALLET_FRESHNESS });

export const useDeposits = (role: Role, enabled = true) =>
  useQuery({ queryKey: qk.deposits(role), queryFn: () => walletApi.deposits(role), enabled, ...WALLET_FRESHNESS });

export const useTransactions = (role: Role, enabled = true) =>
  useQuery({
    queryKey: qk.transactions(role),
    queryFn: () => walletApi.transactions(role),
    enabled,
    ...WALLET_FRESHNESS,
  });

export const useCustomerDeposits = (enabled: boolean) =>
  useQuery({ queryKey: qk.customerDeposits, queryFn: walletApi.customerDeposits, enabled, ...WALLET_FRESHNESS });

export const useDiscount = (enabled = true) =>
  useQuery({ queryKey: qk.discount, queryFn: packageApi.discount, enabled, ...WALLET_FRESHNESS });

// Re-read on every visit: costs move with the discount, and list prices can change.
const PACKAGE_FRESHNESS = { staleTime: 0, refetchOnWindowFocus: true } as const;

export const useCatalog = (enabled = true) =>
  useQuery({ queryKey: qk.catalog, queryFn: packageApi.catalog, enabled, ...PACKAGE_FRESHNESS });

export const useOfferedPackages = () =>
  useQuery({ queryKey: qk.offered, queryFn: packageApi.offered, ...PACKAGE_FRESHNESS });

/** A server that is still being set up changes under the customer's eyes, so it is polled. */
const SETTING_UP = new Set(["pending", "provisioning"]);
const SERVER_POLL = { pending: 4_000, idle: 60_000 } as const;

export const useServers = () =>
  useQuery({
    queryKey: qk.servers,
    queryFn: serverApi.list,
    staleTime: 5_000,
    refetchOnWindowFocus: true,
    refetchInterval: (query) =>
      query.state.data?.some((s) => SETTING_UP.has(s.status)) ? SERVER_POLL.pending : SERVER_POLL.idle,
  });

export const useServer = (id: number) =>
  useQuery({
    queryKey: qk.server(id),
    queryFn: () => serverApi.get(id),
    enabled: Number.isInteger(id) && id > 0,
    staleTime: 5_000,
    refetchOnWindowFocus: true,
    retry: (count, error) => !(error instanceof ApiError && error.status === 404) && count < 2,
    refetchInterval: (query) => (query.state.data && SETTING_UP.has(query.state.data.status) ? 3_000 : 60_000),
  });

/** The list of operating systems rarely changes. */
export const useOsImages = (enabled = true) =>
  useQuery({ queryKey: qk.osImages, queryFn: serverApi.osImages, enabled, staleTime: 10 * 60_000 });

/**
 * A server's login. It is fetched only when the customer asks (`refetch`), lives in memory alone
 * (never in storage), and is dropped a few minutes after the page lets go of it.
 */
export const useServerCredentials = (id: number) =>
  useQuery({
    queryKey: qk.credentials(id),
    queryFn: () => serverApi.credentials(id),
    enabled: false,
    staleTime: Infinity,
    gcTime: 2 * 60_000,
    retry: false,
  });
