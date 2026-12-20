"use client";

import { useQuery } from "@tanstack/react-query";
import { walletApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/api/keys";
import type { Role } from "@/lib/auth/roles";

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
