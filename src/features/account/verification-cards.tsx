"use client";

import { useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Mail, Smartphone, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ToneBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent } from "@/components/ui/card";
import { FormError } from "@/components/shared/fields";
import { OtpInput } from "@/components/shared/otp-input";
import { useCooldown } from "@/hooks/use-cooldown";
import { authApi } from "@/lib/api/endpoints";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { qk } from "@/lib/api/keys";
import type { Role } from "@/lib/auth/roles";
import { formatDate } from "@/lib/utils/format";
import type { User } from "@/types/api";

/** The API allows a new code every 60 seconds. */
const RESEND_SECONDS = 60;

interface CodeCardProps {
  icon: LucideIcon;
  title: string;
  /** Where the code goes, shown to the user. */
  target: string;
  channel: "SMS" | "email";
  verifiedAt: string | null;
  /** Why it matters, shown while unverified. */
  why: string;
  send: () => Promise<unknown>;
  verify: (code: string) => Promise<unknown>;
  /** Called after a successful check, to refresh what the page knows about the user. */
  onVerified: () => void;
  /** Called when the API says there is nothing left to verify. */
  onAlreadyDone?: () => void;
}

function CodeCard({
  icon: Icon,
  title,
  target,
  channel,
  verifiedAt,
  why,
  send,
  verify,
  onVerified,
  onAlreadyDone,
}: CodeCardProps) {
  const cooldown = useCooldown();
  const [asked, setAsked] = useState(false);
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const request = async () => {
    setSending(true);
    setError(null);
    try {
      await send();
      setAsked(true);
      setCode("");
      cooldown.start(RESEND_SECONDS);
      toast.success(`A code is on its way by ${channel}.`);
    } catch (e) {
      // 429: asked again within the minute. 400: it was verified in the meantime.
      if (e instanceof ApiError && e.status === 400 && onAlreadyDone) onAlreadyDone();
      else if (e instanceof ApiError && e.status === 429) cooldown.start(RESEND_SECONDS);
      toast.error(errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const check = async () => {
    if (code.length < 6 || checking) return;
    setChecking(true);
    setError(null);
    try {
      await verify(code);
      toast.success(`${title} verified.`);
      setAsked(false);
      setCode("");
      onVerified();
    } catch (e) {
      setError(e instanceof ApiError ? (e.fieldErrors.code ?? e.message) : errorMessage(e));
      setCode("");
    } finally {
      setChecking(false);
    }
  };

  return (
    <Card className={verifiedAt ? undefined : "border-warning/40"}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{target}</CardDescription>
        <CardAction>
          {
            <ToneBadge tone={verifiedAt ? "success" : "warning"} dot>
              {verifiedAt ? "Verified" : "Not verified"}
            </ToneBadge>
          }
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-4">
        {verifiedAt ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <BadgeCheck className="size-4 text-success" aria-hidden />
            Verified on {formatDate(verifiedAt)}.
          </p>
        ) : (
          <>
            <p className="flex items-start gap-2.5 text-sm text-muted-foreground">
              <Icon className="mt-0.5 size-4 shrink-0 text-brand-ink" aria-hidden />
              {why}
            </p>
            {asked && (
              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  void check();
                }}
              >
                <FormError message={error} />
                <OtpInput autoFocus value={code} onChange={setCode} />
                <Button type="submit" loading={checking} disabled={code.length < 6}>
                  Verify
                </Button>
              </form>
            )}
            <Button
              variant={asked ? "ghost" : "default"}
              size={asked ? "sm" : "default"}
              onClick={request}
              loading={sending}
              disabled={cooldown.active}
            >
              {cooldown.active
                ? `Resend code in ${cooldown.left}s`
                : asked
                  ? "Send a new code"
                  : `Send code by ${channel}`}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Signing in needs a verified phone. A changed number has to be verified again, and the email can
 * be verified here so that it also works for signing in and for password reset.
 */
export function VerificationCards({ role, user }: { role: Role; user: User }) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: qk.me(role) });

  return (
    <>
      {user.phone ? (
        <CodeCard
          icon={Smartphone}
          title="Phone verification"
          target={user.phone}
          channel="SMS"
          verifiedAt={user.phone_verified_at}
          why="You need a verified phone to sign in. Verify it now so you can sign in next time."
          send={() => authApi.resendOtp(role, user.phone!)}
          // Also renews this session's tokens, which is harmless: it is the same account.
          verify={(code) => authApi.verifyOtp(role, { phone: user.phone!, code })}
          onVerified={refresh}
        />
      ) : null}
      <CodeCard
        icon={Mail}
        title="Email verification"
        target={user.email}
        channel="email"
        verifiedAt={user.email_verified_at}
        why="Verify your email to sign in with it and to reset your password by email."
        send={() => authApi.sendEmailOtp(role)}
        verify={async (code) => {
          const updated = await authApi.verifyEmail(role, code);
          if (updated) qc.setQueryData(qk.me(role), updated);
        }}
        onVerified={refresh}
        onAlreadyDone={refresh}
      />
    </>
  );
}
