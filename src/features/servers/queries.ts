"use client";

import { useQuery } from "@tanstack/react-query";
import { useBrand } from "@/components/providers/brand-provider";
import type { Role } from "@/lib/auth/roles";
import { serverApi } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { qk } from "@/lib/api/keys";

/** A server that is still being set up changes under the customer's eyes, so it is polled. */
const SETTING_UP = new Set(["pending", "provisioning"]);
const SERVER_POLL = { pending: 10_000, idle: 60_000 } as const;

export const useServers = (enabled = true) =>
  useQuery({
    queryKey: qk.servers,
    queryFn: serverApi.list,
    enabled,
    staleTime: 5_000,
    refetchOnWindowFocus: true,
    refetchInterval: (query) =>
      query.state.data?.some((s) => SETTING_UP.has(s.status)) ? SERVER_POLL.pending : SERVER_POLL.idle,
  });

/** The reseller console controls its customers' servers through the same screens. */
export const useServerRole = (): Role => (useBrand().area === "reseller" ? "provider" : "customer");

export const useServer = (id: number) => {
  const role = useServerRole();
  return useQuery({
    queryKey: qk.server(id),
    queryFn: () => serverApi.get(role, id),
    enabled: Number.isInteger(id) && id > 0,
    staleTime: 5_000,
    refetchOnWindowFocus: true,
    retry: (count, error) => !(error instanceof ApiError && error.status === 404) && count < 2,
    refetchInterval: (query) => (query.state.data && SETTING_UP.has(query.state.data.status) ? 10_000 : 60_000),
  });
};

export const useOsImages = (role: Role, enabled = true) =>
  useQuery({ queryKey: qk.osImages(role), queryFn: () => serverApi.osImages(role), enabled, staleTime: 10 * 60_000 });

export const useServerCredentials = (id: number) => {
  const role = useServerRole();
  return useQuery({
    queryKey: qk.credentials(id),
    queryFn: () => serverApi.credentials(role, id),
    enabled: false,
    staleTime: Infinity,
    gcTime: 2 * 60_000,
    retry: false,
  });
};

export const useVmStatus = (id: number, enabled: boolean) => {
  const role = useServerRole();
  return useQuery({
    queryKey: qk.vmStatus(id),
    queryFn: () => serverApi.status(role, id),
    enabled: enabled && id > 0,
    retry: false,
    staleTime: 5_000,
    refetchOnWindowFocus: true,
    // Faster while a power action is still working through.
    refetchInterval: (query) => (query.state.data?.is_busy ? 10_000 : 30_000),
  });
};
