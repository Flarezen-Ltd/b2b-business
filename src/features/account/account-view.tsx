"use client";

import { CardSkeleton } from "@/components/shared/loading";
import { PageHeader } from "@/components/shared/page-header";
import { useMe } from "./queries";
import type { Role } from "@/lib/auth/roles";
import { AutoRenewCard } from "./auto-renew-card";
import { PasswordForm } from "./password-form";
import { ProfileForm } from "./profile-form";
import { VerificationCards } from "./verification-cards";

export function AccountView({ role }: { role: Role }) {
  const { data: user } = useMe(role);

  return (
    <>
      <PageHeader title="Account" description="Manage your profile, verification and password." />
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          {user ? <ProfileForm role={role} user={user} /> : <CardSkeleton rows={4} />}
          {role === "customer" && user && <AutoRenewCard user={user} />}
          <PasswordForm role={role} />
        </div>
        <div className="flex flex-col gap-5">
          {user ? <VerificationCards role={role} user={user} /> : <CardSkeleton rows={2} />}
        </div>
      </div>
    </>
  );
}
