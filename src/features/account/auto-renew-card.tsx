"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useId } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { useAppMutation } from "@/hooks/use-app-mutation";
import { authApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/api/keys";
import type { User } from "@/types/api";

/** Customers: renewal on or off for every service, and the default for new orders. */
export function AutoRenewCard({ user }: { user: User }) {
  const qc = useQueryClient();
  const id = useId();
  const toggle = useAppMutation({
    mutationFn: (next: boolean) => authApi.setAccountAutoRenew(next),
    onSuccess: (data) =>
      toast.success(data.auto_renew ? "Auto-renewal is on for all your services." : "Auto-renewal is off."),
    onSettled: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: qk.me("customer") }),
        qc.invalidateQueries({ queryKey: qk.servers }),
        qc.invalidateQueries({ queryKey: qk.wallet("customer") }),
      ]),
  });
  const on = toggle.isPending ? toggle.variables : (user.auto_renew ?? true);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Auto-renew</CardTitle>
        <CardDescription>Applies to all your services and is the default for new ones.</CardDescription>
      </CardHeader>
      <CardContent className="flex items-start justify-between gap-4">
        <label htmlFor={id} className="min-w-0 text-sm text-muted-foreground">
          {on
            ? "Services renew from your wallet at their due date. Turning it on also pays any expired service within the hour."
            : "Services are suspended at their due date without a charge. You can still change each one on its own page."}
        </label>
        <Switch id={id} checked={on} disabled={toggle.isPending} onCheckedChange={(next) => toggle.mutate(next)} />
      </CardContent>
    </Card>
  );
}
