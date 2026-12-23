"use client";

import Link from "next/link";
import { ButtonLink } from "@/components/shared/button-link";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";
import { formatMoney, sumMinor, toMinor } from "@/lib/utils/money";
import type { CustomerVm, VirtualMachine } from "@/types/api";
import { daysUntil } from "./parts";

const RENEWAL_DAYS = 30;
const LISTED = 5;

type Service = VirtualMachine | CustomerVm;

/** Running services that reach their due date within `days`, soonest first. */
export const dueWithin = <T extends Service>(servers: readonly T[], days = RENEWAL_DAYS): T[] =>
  servers
    .filter((s) => s.status === "active" && daysUntil(s.next_due_at) <= days)
    .sort((a, b) => a.next_due_at.localeCompare(b.next_due_at));

/** The next 30 days as a line of days: when services renew, for how much, and whether the wallet covers it. */
export function RenewalTimeline({ servers, balance }: { servers: Service[]; balance: string | undefined }) {
  const due = dueWithin(servers);
  const renewing = due.filter((s) => s.auto_renew);
  const ending = due.length - renewing.length;
  const price = sumMinor(renewing, (s) => s.price);
  const selling = servers.some((s) => "customer" in s);
  const needed = selling ? sumMinor(renewing, (s) => ("cost" in s ? s.cost : "0")) : price;
  const short = balance === undefined ? 0 : Math.max(0, needed - toMinor(balance));

  const days = Array.from({ length: RENEWAL_DAYS + 1 }, (_, day) => {
    const items = due.filter((s) => Math.max(0, daysUntil(s.next_due_at)) === day);
    return { day, amount: sumMinor(items, (s) => s.price), ends: items.some((s) => !s.auto_renew) };
  });
  const top = Math.max(1, ...days.map((d) => d.amount));

  return (
    <section aria-labelledby="renewals-heading" className="rounded-xl border bg-card">
      <div className="flex flex-wrap items-start justify-between gap-4 p-4 sm:p-5">
        <div className="min-w-0">
          <h2 id="renewals-heading" className="font-semibold">
            Renewals in the next {RENEWAL_DAYS} days
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {!due.length
              ? "Nothing renews in this period."
              : !renewing.length
                ? "No charges in this period."
                : selling
                  ? `Customers pay ${formatMoney(price)}. Your cost is ${formatMoney(needed)}.`
                  : `${formatMoney(price)} will be charged to your wallet.`}{" "}
            {short > 0 ? (
              <span className="font-medium text-warning">Your wallet is {formatMoney(short)} short.</span>
            ) : (
              renewing.length > 0 && balance !== undefined && "Your wallet covers it."
            )}
          </p>
        </div>
        {short > 0 && (
          <ButtonLink href="/wallet?add=1" size="sm">
            Add funds
          </ButtonLink>
        )}
      </div>

      {due.length > 0 && (
        <>
          <div aria-hidden className="px-4 sm:px-5">
            <div className="flex h-24 items-end gap-0.5 sm:gap-1">
              {days.map(({ day, amount, ends }) => (
                <span
                  key={day}
                  className={cn(
                    "min-h-1 flex-1 rounded-t-sm",
                    !amount ? "bg-muted" : ends ? "bg-warning" : "bg-primary",
                  )}
                  style={{ height: amount ? `${Math.max(18, (amount / top) * 100)}%` : undefined }}
                />
              ))}
            </div>
            <div className="flex justify-between border-t pt-2 text-xs text-muted-foreground">
              <span>Today</span>
              <span>10 days</span>
              <span>20 days</span>
              <span>30 days</span>
            </div>
          </div>
          <ul className="mt-4 divide-y border-t">
            {due.slice(0, LISTED).map((s) => (
              <li key={s.id} className="flex items-baseline gap-4 px-4 py-2.5 text-sm sm:px-5">
                <span className="w-24 shrink-0 text-muted-foreground tabular-nums">
                  {formatDate(s.next_due_at, false)}
                </span>
                <span className="min-w-0 flex-1">
                  <Link href={`/services/${s.id}`} className="font-medium break-all hover:underline">
                    {s.hostname}
                  </Link>
                  {!s.auto_renew && (
                    <span className="block text-xs font-medium text-warning">
                      Auto-renew is off, so it is suspended
                    </span>
                  )}
                </span>
                <span className="shrink-0 tabular-nums">
                  {s.auto_renew ? formatMoney(toMinor(s.price)) : "No charge"}
                </span>
              </li>
            ))}
          </ul>
          {(due.length > LISTED || ending > 0) && (
            <p className="border-t px-4 py-2.5 text-sm text-muted-foreground sm:px-5">
              {due.length > LISTED && (
                <Link href="/services" className="font-medium text-brand-ink hover:underline">
                  See all {due.length}
                </Link>
              )}
              {due.length > LISTED && ending > 0 && ". "}
              {ending > 0 && "Amber days include a service that stops instead of renewing."}
            </p>
          )}
        </>
      )}
    </section>
  );
}
