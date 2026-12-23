"use client";

import { History, Mail, MessageSquare, ScrollText, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { TextField } from "@/components/shared/fields";
import { CardSkeleton } from "@/components/shared/loading";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { StickyToolbar } from "@/components/shared/sticky-toolbar";
import { ToneBadge } from "@/components/shared/status-badge";
import { Card } from "@/components/ui/card";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate, titleCase } from "@/lib/utils/format";
import type { DeliveryStatus } from "@/types/api";
import { ActiveGate } from "./active-gate";
import { useAuditLogs, useEmailLog, useEmailLogs, useSmsLogs } from "./queries";

type Show = "audit" | "email" | "sms";

const DELIVERY_TONE = { sent: "success", pending: "warning", failed: "danger" } as const;

function Delivery({ status }: { status: DeliveryStatus }) {
  return <ToneBadge tone={DELIVERY_TONE[status]}>{titleCase(status)}</ToneBadge>;
}

function Person({ id, name }: { id: number | null; name: string | null }) {
  if (!name) return <span className="text-muted-foreground">—</span>;
  return id ? (
    <Link href={`/customers/${id}`} className="relative z-10 hover:text-brand-ink hover:underline">
      {name}
    </Link>
  ) : (
    <>{name}</>
  );
}

const Th = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <th scope="col" className={`px-4 py-3 font-medium ${className}`}>
    {children}
  </th>
);

/** One list: its loading, error and empty states, a search over what is loaded, and the table. */
function LogTable<T extends { id: number }>({
  query,
  label,
  placeholder,
  searchText,
  head,
  row,
  empty,
}: {
  query: { data: T[] | undefined; error: unknown; isPending: boolean; refetch: () => unknown };
  label: string;
  placeholder: string;
  searchText: (item: T) => string;
  head: ReactNode;
  row: (item: T) => ReactNode;
  empty: string;
}) {
  const [search, setSearch] = useState("");
  const items = useMemo(() => query.data ?? [], [query.data]);
  const text = search.trim().toLowerCase();
  const visible = useMemo(
    () => items.filter((item) => !text || searchText(item).toLowerCase().includes(text)),
    [items, text, searchText],
  );

  if (query.isPending) return <CardSkeleton rows={6} />;
  if (!query.data) {
    return (
      <Card>
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      </Card>
    );
  }
  if (!items.length) {
    return (
      <Card>
        <EmptyState icon={ScrollText} title={`No ${label} yet`} description={empty} />
      </Card>
    );
  }
  return (
    <Card className="scroll-mt-16 gap-0 overflow-clip py-0">
      <StickyToolbar className="rounded-t-xl p-4">
        <div className="relative lg:w-72">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <TextField
            type="search"
            aria-label={`Search ${label}`}
            placeholder={placeholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 pl-9"
          />
        </div>
      </StickyToolbar>
      {visible.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[46rem] text-left text-sm">
            <caption className="sr-only">{label}, newest first (the latest 500)</caption>
            <thead className="text-xs uppercase tracking-wide text-muted-foreground">
              <tr>{head}</tr>
            </thead>
            <tbody>{visible.map(row)}</tbody>
          </table>
        </div>
      ) : (
        <EmptyState icon={Search} title="Nothing matches" description="Try another search." />
      )}
    </Card>
  );
}

const when = (value: string) => (
  <span className="whitespace-nowrap text-xs text-muted-foreground">{formatDate(value)}</span>
);

function Audit() {
  return (
    <LogTable
      query={useAuditLogs()}
      label="events"
      placeholder="Event, customer or server"
      empty="Sign-ups, orders, payments and server changes show up here."
      searchText={(l) => `${l.event} ${l.message} ${l.customer_name ?? ""} ${l.hostname ?? ""} ${l.actor}`}
      head={
        <>
          <Th>Event</Th>
          <Th>Customer</Th>
          <Th>Server</Th>
          <Th>By</Th>
          <Th className="text-right">When</Th>
        </>
      }
      row={(l) => (
        <tr key={l.id} className="relative border-t border-border hover:bg-muted/40">
          <td className="px-4 py-3">
            <p className="font-medium leading-tight">{titleCase(l.event)}</p>
            <p className="text-xs text-muted-foreground">{l.message}</p>
          </td>
          <td className="px-4 py-3">
            <Person id={l.customer_id} name={l.customer_name} />
          </td>
          <td className="px-4 py-3">
            {l.vm_id ? (
              <Link href={`/services/${l.vm_id}`} className="break-all hover:text-brand-ink hover:underline">
                {l.hostname ?? `#${l.vm_id}`}
              </Link>
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </td>
          <td className="px-4 py-3 text-muted-foreground">{l.actor}</td>
          <td className="px-4 py-3 text-right">{when(l.created_at)}</td>
        </tr>
      )}
    />
  );
}

function Emails({ onOpen }: { onOpen: (id: number) => void }) {
  return (
    <LogTable
      query={useEmailLogs()}
      label="emails"
      placeholder="Subject, address or customer"
      empty="Emails sent to your customers show up here."
      searchText={(l) => `${l.subject} ${l.to_email} ${l.kind} ${l.customer_name ?? ""}`}
      head={
        <>
          <Th>Subject</Th>
          <Th>Customer</Th>
          <Th>Status</Th>
          <Th className="text-right">Sent</Th>
        </>
      }
      row={(l) => (
        <tr key={l.id} className="relative border-t border-border hover:bg-muted/40">
          <td className="px-4 py-3">
            <button
              type="button"
              onClick={() => onOpen(l.id)}
              className="text-left font-medium leading-tight after:absolute after:inset-0 hover:text-brand-ink focus-visible:outline-2 focus-visible:outline-ring"
            >
              {l.subject}
            </button>
            <p className="break-all text-xs text-muted-foreground">
              {titleCase(l.kind)} · {l.to_email}
            </p>
          </td>
          <td className="px-4 py-3">
            <Person id={l.customer_id} name={l.customer_name} />
          </td>
          <td className="px-4 py-3">
            <Delivery status={l.status} />
          </td>
          <td className="px-4 py-3 text-right">{when(l.created_at)}</td>
        </tr>
      )}
    />
  );
}

function Sms() {
  return (
    <LogTable
      query={useSmsLogs()}
      label="text messages"
      placeholder="Message, phone or customer"
      empty="Text messages sent to your customers show up here."
      searchText={(l) => `${l.text} ${l.to_phone} ${l.kind} ${l.customer_name ?? ""}`}
      head={
        <>
          <Th>Message</Th>
          <Th>Customer</Th>
          <Th>Status</Th>
          <Th className="text-right">Sent</Th>
        </>
      }
      row={(l) => (
        <tr key={l.id} className="relative border-t border-border hover:bg-muted/40">
          <td className="px-4 py-3">
            <p className="break-words leading-tight">{l.text}</p>
            <p className="font-mono text-xs text-muted-foreground">
              {titleCase(l.kind)} · {l.to_phone}
            </p>
          </td>
          <td className="px-4 py-3">
            <Person id={l.customer_id} name={l.customer_name} />
          </td>
          <td className="px-4 py-3">
            <Delivery status={l.status} />
          </td>
          <td className="px-4 py-3 text-right">{when(l.created_at)}</td>
        </tr>
      )}
    />
  );
}

/** One email as it was sent. The HTML is the customer-facing page, so it stays in a sandboxed frame. */
function EmailSheet({ id, onClose }: { id: number | null; onClose: () => void }) {
  const query = useEmailLog(id);
  const mail = query.data;
  return (
    <Sheet open={id !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full gap-0 sm:max-w-xl">
        <SheetHeader className="border-b border-border pr-12">
          <SheetTitle className="break-words">{mail?.subject ?? <Skeleton className="h-5 w-56" />}</SheetTitle>
          <SheetDescription className="break-all">
            {mail ? `To ${mail.to_email} · ${formatDate(mail.created_at)}` : "Loading…"}
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {query.isError ? (
            <ErrorState error={query.error} onRetry={() => query.refetch()} />
          ) : !mail ? (
            <Skeleton className="h-72 w-full" />
          ) : mail.html ? (
            <iframe
              title={mail.subject}
              sandbox=""
              srcDoc={mail.html}
              className="h-[32rem] w-full rounded-xl border border-border bg-white"
            />
          ) : (
            <pre className="whitespace-pre-wrap break-words rounded-xl border border-border bg-muted/30 p-4 text-sm">
              {mail.text}
            </pre>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Body() {
  const [show, setShow] = useState<Show>("audit");
  const [email, setEmail] = useState<number | null>(null);
  return (
    <div className="space-y-5">
      <Tabs value={show} onValueChange={(v) => setShow(v as Show)}>
        <TabsList className="max-w-full justify-start overflow-x-auto">
          <TabsTrigger value="audit">
            <History className="size-4" aria-hidden /> Events
          </TabsTrigger>
          <TabsTrigger value="email">
            <Mail className="size-4" aria-hidden /> Emails
          </TabsTrigger>
          <TabsTrigger value="sms">
            <MessageSquare className="size-4" aria-hidden /> Texts
          </TabsTrigger>
        </TabsList>
      </Tabs>
      {show === "audit" && <Audit />}
      {show === "email" && <Emails onOpen={setEmail} />}
      {show === "sms" && <Sms />}
      <EmailSheet id={email} onClose={() => setEmail(null)} />
    </div>
  );
}

export function ActivityView() {
  return (
    <ActiveGate
      title="Activity log"
      description="Everything that happened on your portal, and every email and text sent to your customers."
    >
      <Body />
    </ActiveGate>
  );
}
