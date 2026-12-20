"use client";

import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/spinner";
import { useMe } from "@/hooks/queries";
import type { Role } from "@/lib/auth/roles";
import { PasswordForm } from "./password-form";
import { ProfileForm } from "./profile-form";
import { VerificationCards } from "./verification-cards";

export function AccountView({ role }: { role: Role }) {
  const { data: user } = useMe(role);

  return (
    <>
      <PageHeader title="Account" description="Manage your profile, verification and password." />
      <div className="grid items-start gap-5 stagger lg:grid-cols-2">
        {user ? <ProfileForm role={role} user={user} /> : <Skeleton className="h-96 rounded-2xl" />}
        <PasswordForm role={role} />
        {user ? <VerificationCards role={role} user={user} /> : <Skeleton className="h-64 rounded-2xl" />}
      </div>
    </>
  );
}
