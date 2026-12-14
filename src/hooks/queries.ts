"use client";

import { useQuery } from "@tanstack/react-query";
import { authApi, brandApi, companyApi } from "@/lib/api/endpoints";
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
