"use client";

import { BadgeCheck, Mail, Phone, ShieldCheck, UserRound } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/spinner";
import { useMe } from "@/hooks/queries";
import type { Role } from "@/lib/auth/roles";
import { formatDate } from "@/lib/utils/format";

export function ProfileCard({ role }: { role: Role }) {
  const { data: user } = useMe(role);
  if (!user) return <Skeleton className="h-64 rounded-2xl" />;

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
      <CardHeader
        title="Your details"
        description={
          <Link href={`/${role}/account`} className="font-semibold text-brand-ink hover:underline">
            {verified ? "Edit profile" : "Verify your phone"}
          </Link>
        }
        action={
          <Badge tone={verified ? "success" : "warning"} dot>
            {verified ? "Verified" : "Unverified"}
          </Badge>
        }
      />
      <CardBody>
        <dl className="grid gap-2 stagger sm:grid-cols-2">
          {rows.map((row) => (
            <div
              key={row.label}
              className="group -m-1 flex min-w-0 gap-3 rounded-xl p-3 transition-colors hover:bg-surface-2/60"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-1/10 text-brand-ink transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                <row.icon className="size-5" />
              </span>
              <div className="min-w-0">
                <dt className="text-xs text-muted">{row.label}</dt>
                <dd className="break-words text-sm font-medium">{row.value}</dd>
              </div>
            </div>
          ))}
        </dl>
      </CardBody>
    </Card>
  );
}
