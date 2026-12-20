"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { authApi, brandApi, companyApi, packageApi, salesApi, serverApi, walletApi } from "@/lib/api/endpoints";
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

/** How often a pending decision is checked for. Only runs while the tab is visible. */
const REVIEW_POLL_MS = 5_000;

/** Everything the review outcome unlocks or changes on screen. */
const AFTER_REVIEW: readonly (readonly unknown[])[] = [qk.documents, qk.brand, qk.catalog, ["wallet", "provider"]];

export const useCompany = (enabled = true) => {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: qk.company,
    queryFn: companyApi.get,
    enabled,
    refetchOnWindowFocus: true,
    // Waiting on the reviewer: pick the decision up by itself, without a page reload.
    refetchInterval: (q) => {
      const stage = q.state.data?.stage;
      return stage === "documents" || stage === "review" ? REVIEW_POLL_MS : false;
    },
  });

  const status = query.data?.status;
  const previous = useRef(status);
  useEffect(() => {
    const before = previous.current;
    previous.current = status;
    if (!before || before === status) return;
    AFTER_REVIEW.forEach((queryKey) => void qc.invalidateQueries({ queryKey }));
    // Several components read this query; the id keeps it to one message.
    if (status === "active")
      toast.success("Your company was approved. Everything is unlocked.", { id: "company-status" });
    else if (status === "suspended") toast.error("Your company was suspended.", { id: "company-status" });
  }, [status, qc]);

  return query;
};

/**
 * While a document waits for its review, it is re-read every few seconds, so an approval or a
 * rejection appears the moment it happens. File links are temporary signed URLs, so they never go stale.
 */
export const useDocuments = (enabled: boolean) =>
  useQuery({
    queryKey: qk.documents,
    queryFn: companyApi.documents,
    enabled,
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchInterval: (q) => (q.state.data?.some((d) => d.status === "pending") ? REVIEW_POLL_MS : false),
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

/** Live state of a running server: slow and fallible, so it never blocks the page. */
export const useVmStatus = (id: number, enabled: boolean) =>
  useQuery({
    queryKey: qk.vmStatus(id),
    queryFn: () => serverApi.status(id),
    enabled: enabled && id > 0,
    retry: false,
    staleTime: 5_000,
    refetchOnWindowFocus: true,
    // Faster while a power action is still working through.
    refetchInterval: (query) => (query.state.data?.is_busy ? 3_000 : 20_000),
  });

export const useCustomerServers = (enabled = true) =>
  useQuery({
    queryKey: qk.customerServers,
    queryFn: salesApi.customerServers,
    enabled,
    staleTime: 10_000,
    refetchOnWindowFocus: true,
    refetchInterval: (query) =>
      query.state.data?.some((s) => SETTING_UP.has(s.status)) ? SERVER_POLL.pending : SERVER_POLL.idle,
  });

export const useSalesReport = (range: { start?: string; end?: string }, enabled = true) =>
  useQuery({
    queryKey: qk.sales(range.start, range.end),
    queryFn: () => salesApi.report(range),
    enabled,
    staleTime: 0,
    refetchOnWindowFocus: true,
    placeholderData: (previous) => previous,
  });
