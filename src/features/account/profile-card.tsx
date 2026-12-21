"use client";

import { CardSkeleton } from "@/components/shared/loading";
import { BadgeCheck, Mail, Phone, ShieldCheck, UserRound } from "lucide-react";
import Link from "next/link";
import { ToneBadge } from "@/components/shared/status-badge";
import { Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent } from "@/components/ui/card";
import { useMe } from "./queries";
import type { Role } from "@/lib/auth/roles";
import { formatDate } from "@/lib/utils/format";

export function ProfileCard({ role }: { role: Role }) {
  const { data: user } = useMe(role);
  if (!user) return <CardSkeleton rows={3} />;

  // Signing in goes by the phone, so that is what "verified" means for the account.
  const verified = Boolean(user.phone_verified_at);
  const rows = [
    { icon: UserRound, label: "Full name", value: user.full_name },
    { icon: Mail, label: "Email", value: user.email },
    { icon: Phone, label: "Phone", value: user.phone || "Not provided" },
    {
      icon: ShieldCheck,
      label: "Phone verified",
      value: user.phone_verified_at ? formatDate(user.phone_verified_at) : "Not verified",
    },
    {
      icon: BadgeCheck,
      label: "Email verified",
      value: user.email_verified_at ? formatDate(user.email_verified_at) : "Not verified",
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your details</CardTitle>
        <CardDescription>
          {
            <Link href={`/account`} className="font-semibold text-primary hover:underline">
              {verified ? "Edit profile" : "Verify your phone"}
            </Link>
          }
        </CardDescription>
        <CardAction>
          {
            <ToneBadge tone={verified ? "success" : "warning"} dot>
              {verified ? "Verified" : "Unverified"}
            </ToneBadge>
          }
        </CardAction>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {rows.map((row) => (
            <div
              key={row.label}
              className="group -m-1 flex min-w-0 gap-3 rounded-xl p-3 transition-colors hover:bg-muted/60"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary transition-transform duration-300">
                <row.icon className="size-4" />
              </span>
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">{row.label}</dt>
                <dd className="break-words text-sm font-medium">{row.value}</dd>
              </div>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
