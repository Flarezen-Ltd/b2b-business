"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ROLE_HOME, type Role } from "@/lib/auth/roles";

/** Called once the BFF has set the session cookies. */
export function useEnterPortal(role: Role) {
  const router = useRouter();
  const qc = useQueryClient();
  return (destination: string = ROLE_HOME[role]) => {
    // Never show data cached for whoever was signed in before.
    qc.clear();
    toast.success("You're signed in.");
    router.replace(destination);
  };
}
