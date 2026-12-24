"use client";

import { CalendarClock } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Chips } from "@/components/shared/chips";
import { ListSkeleton } from "@/components/shared/loading";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";
import { formatMoney, toMinor } from "@/lib/utils/money";
import { useUpcomingRenewals } from "./queries";

type Days = "7" | "14" | "30";
const SHOWN = 5;

const Figure = ({ label, value, tone }: { label: string; value: string; tone?: "warning" | "success" }) => (
  <div className="rounded-lg border border-border bg-muted/30 px-4 py-3">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p
      className={cn(
        "mt-0.5 text-lg font-semibold tabular-nums",
        tone === "warning" && "text-warning",
        tone === "success" && "text-success",
      )}
    >
      {value}
    </p>
  </div>
);

/** What the owner's wallet has to cover for the renewals coming up, and how much is missing. */
export function UpcomingRenewalsCard({ currency, onAddFunds }: { currency: string; onAddFunds: () => void }) {
  const [days, setDays] = useState<Days>("7");
  const [all, setAll] = useState(false);
  const renewals = useUpcomingRenewals(Number(days));
  const money = (value: string) => formatMoney(toMinor(value), currency);

  const data = renewals.data;
  const short = data ? toMinor(data.shortfall) > 0 : false;
  const rows = data ? (all ? data.renewals : data.renewals.slice(0, SHOWN)) : [];

  return (
    <Card className="gap-0 overflow-clip py-0">
      <CardHeader className="border-b border-border py-4">
        <CardTitle>Upcoming renewals</CardTitle>
        <CardDescription>What your wallet has to cover to keep customers&apos; services running.</CardDescription>
        <CardAction>
          <Chips
            label="Renewals due within"
            value={days}
            onChange={(value) => {
              setDays(value);
              setAll(false);
            }}
            options={[
              { value: "7", label: "7 days" },
              { value: "14", label: "14 days" },
              { value: "30", label: "30 days" },
            ]}
          />
        </CardAction>
      </CardHeader>

      {renewals.isPending ? (
        <ListSkeleton rows={3} />
      ) : renewals.isError && !data ? (
        <ErrorState error={renewals.error} onRetry={() => renewals.refetch()} />
      ) : data ? (
        <>
          <CardContent className="grid gap-3 py-4 sm:grid-cols-3">
            <Figure label="Wallet balance" value={money(data.balance)} />
            <Figure label="Needed to renew" value={money(data.required)} />
            <Figure
              label={short ? "Add to cover them" : "Shortfall"}
              value={short ? money(data.shortfall) : "None"}
              tone={short ? "warning" : "success"}
            />
          </CardContent>

          {short && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-warning/5 px-5 py-3 text-sm">
              <p className="text-warning">
                Your wallet is short. Services that cannot renew are suspended until the funds arrive.
              </p>
              <Button size="sm" onClick={onAddFunds}>
                Add funds
              </Button>
            </div>
          )}

          {data.renewals.length ? (
            <>
              <ul className="divide-y divide-border border-t border-border">
                {rows.map((vm) => (
                  <li
                    key={`${vm.id}-${vm.next_due_at}`}
                    className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-muted/40"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/services/${vm.id}`}
                        className="break-all text-sm font-medium transition-colors hover:text-primary"
                      >
                        {vm.hostname}
                      </Link>
                      <p className="truncate text-xs text-muted-foreground">
                        {vm.is_own ? "You" : vm.customer.full_name} · {vm.name}
                        {vm.status === "suspended" && " · suspended, renews when paid"}
                      </p>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <p className="text-sm font-semibold">{money(vm.cost)}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(vm.next_due_at, false)} · {vm.cycle}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
              {data.renewals.length > SHOWN && (
                <div className="border-t border-border px-5 py-3 text-center">
                  <Button variant="outline" size="sm" onClick={() => setAll((v) => !v)}>
                    {all ? "Show fewer" : `Show all ${data.renewals.length}`}
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div className="border-t border-border">
              <EmptyState
                icon={CalendarClock}
                title={`Nothing renews in the next ${days} days`}
                description="Services with auto-renew off or suspended by you are not counted."
              />
            </div>
          )}
        </>
      ) : null}
    </Card>
  );
}
