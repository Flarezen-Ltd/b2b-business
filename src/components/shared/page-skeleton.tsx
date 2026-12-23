"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  CardGridSkeleton,
  CardSkeleton,
  FormSkeleton,
  ListSkeleton,
  StatGridSkeleton,
} from "@/components/shared/loading";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const Header = ({ action }: { action?: boolean }) => (
  <div className="mb-6 flex items-end justify-between gap-4">
    <div className="space-y-2">
      <Skeleton className="h-7 w-56" />
      <Skeleton className="h-4 w-72 max-w-full" />
    </div>
    {action && <Skeleton className="h-9 w-32 shrink-0" />}
  </div>
);

const Toolbar = () => (
  <div className="flex gap-2 border-b p-4">
    <Skeleton className="h-8 w-16" />
    <Skeleton className="h-8 w-20" />
    <Skeleton className="h-8 w-24" />
  </div>
);

const Dashboard = () => (
  <>
    <Header action />
    <div className="space-y-5">
      <Skeleton className="h-5 w-56" />
      <StatGridSkeleton />
      <CardSkeleton chart />
      <CardSkeleton rows={3} />
    </div>
  </>
);

const List = ({ figures = 3 }: { figures?: number }) => (
  <>
    <Header />
    <div className="space-y-5">
      <StatGridSkeleton count={figures} />
      <Card className="gap-0 py-0">
        <Toolbar />
        <ListSkeleton rows={5} />
      </Card>
    </div>
  </>
);

const Wallet = () => (
  <>
    <Header />
    <div className="space-y-5">
      <Card className="gap-4 p-6">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-9 w-28" />
      </Card>
      <StatGridSkeleton />
      <CardSkeleton chart />
    </div>
  </>
);

const Packages = () => (
  <>
    <Header />
    <div className="space-y-4">
      <Skeleton className="h-16 w-full rounded-xl" />
      <CardGridSkeleton />
    </div>
  </>
);

const Settings = () => (
  <>
    <Header />
    <div className="space-y-5">
      {[3, 2].map((fields) => (
        <Card key={fields}>
          <CardContent>
            <FormSkeleton fields={fields} />
          </CardContent>
        </Card>
      ))}
    </div>
  </>
);

const Detail = () => (
  <>
    <Skeleton className="mb-4 h-5 w-28" />
    <Card className="mb-5 gap-0 py-0">
      <div className="flex items-center gap-4 p-6 sm:p-8">
        <Skeleton className="size-16 shrink-0 rounded-xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-8 w-64 max-w-full" />
          <Skeleton className="h-4 w-48 max-w-full" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 border-t p-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-5 w-24" />
          </div>
        ))}
      </div>
    </Card>
    <div className="grid items-start gap-5 lg:grid-cols-[1.5fr_1fr]">
      <CardSkeleton rows={3} />
      <CardSkeleton rows={3} />
    </div>
  </>
);

const SHAPES: Record<string, () => ReactNode> = {
  dashboard: Dashboard,
  wallet: Wallet,
  packages: Packages,
  account: Settings,
  brand: Settings,
  company: Settings,
  services: () => <List figures={4} />,
  sales: () => <List figures={4} />,
};

/** The page that is loading, in its own shape, so nothing jumps when the content lands. */
export function PageSkeleton() {
  // On the server the path can still carry the app that `proxy.ts` rewrote it to.
  const path = usePathname().replace(/^\/(provider|customer)(?=\/)/, "");
  const [section = "", id] = path.split("/").filter(Boolean);
  const Shape = id ? Detail : (SHAPES[section] ?? List);
  return (
    <div role="status" aria-busy="true" aria-label="Loading">
      <Shape />
    </div>
  );
}

/** The whole app before the account is known: sidebar, header and page. */
export function AppSkeleton({ sidebarOpen }: { sidebarOpen: boolean }) {
  return (
    <div className="flex min-h-dvh bg-background">
      <div
        className={
          sidebarOpen
            ? "hidden w-64 shrink-0 border-r bg-sidebar p-2 md:block"
            : "hidden w-12 shrink-0 border-r bg-sidebar p-2 md:block"
        }
      >
        <Skeleton className={sidebarOpen ? "mb-3 h-8 w-40" : "mb-3 size-8"} />
        {sidebarOpen && <Skeleton className="mb-4 h-24 w-full rounded-lg" />}
        <div className="space-y-2">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex h-16 items-center justify-end gap-2 border-b px-4 sm:px-6">
          <Skeleton className="h-8 w-8 sm:w-64" />
          <Skeleton className="size-8" />
        </div>
        <div className="mx-auto w-full max-w-7xl px-4 pt-6 pb-24 sm:px-6 lg:pt-8">
          <PageSkeleton />
        </div>
      </div>
    </div>
  );
}
