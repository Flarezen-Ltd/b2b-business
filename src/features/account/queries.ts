"use client";

import { useQuery } from "@tanstack/react-query";
import { authApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/api/keys";
import type { Role } from "@/lib/auth/roles";

export const useMe = (role: Role) =>
  useQuery({
    queryKey: qk.me(role),
    queryFn: () => authApi.me(role),
    staleTime: 60_000,
    retry: false,
  });
