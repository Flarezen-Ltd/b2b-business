"use client";

import { useQuery } from "@tanstack/react-query";
import { serverApi } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { qk } from "@/lib/api/keys";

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

export const useOsImages = (enabled = true) =>
  useQuery({ queryKey: qk.osImages, queryFn: serverApi.osImages, enabled, staleTime: 10 * 60_000 });

export const useServerCredentials = (id: number) =>
  useQuery({
    queryKey: qk.credentials(id),
    queryFn: () => serverApi.credentials(id),
    enabled: false,
    staleTime: Infinity,
    gcTime: 2 * 60_000,
    retry: false,
  });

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
