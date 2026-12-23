import { StatStrip } from "@/components/shared/stat-card";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Same frame as a `StatStrip` of `StatCard`s. */
export function StatGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <StatStrip>
      {range(count).map((i) => (
        <div key={i} className="space-y-3 bg-card p-4 sm:p-5">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-7 w-28" />
          <Skeleton className="h-3 w-20" />
        </div>
      ))}
    </StatStrip>
  );
}

/** Rows of icon, two lines of text and a badge, as in document, deposit and transaction lists. */
export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <ul className="divide-y">
      {range(rows).map((i) => (
        <li key={i} className="flex items-center gap-3 px-5 py-4">
          <Skeleton className="size-9 shrink-0 rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-1/4" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
        </li>
      ))}
    </ul>
  );
}

/** A card with a title, a description and either list rows or a block (`chart`). */
export function CardSkeleton({ rows = 3, chart, className }: { rows?: number; chart?: boolean; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader className="gap-2">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </CardHeader>
      {chart ? (
        <CardContent>
          <Skeleton className="h-56 w-full" />
        </CardContent>
      ) : (
        <ListSkeleton rows={rows} />
      )}
    </Card>
  );
}

/** Label and input pairs, then a button. */
export function FormSkeleton({ fields = 3 }: { fields?: number }) {
  return (
    <div className="space-y-5">
      {range(fields).map((i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-9 w-full" />
        </div>
      ))}
      <Skeleton className="h-9 w-32" />
    </div>
  );
}

/** A grid of product cards: title, price, spec lines and a button. */
export function CardGridSkeleton({ count = 3, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3", className)}>
      {range(count).map((i) => (
        <Card key={i} className="gap-4 p-6">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-5 w-14 rounded-full" />
          </div>
          <Skeleton className="h-8 w-28" />
          <div className="space-y-2.5">
            {range(4).map((j) => (
              <Skeleton key={j} className="h-4 w-full" />
            ))}
          </div>
          <Skeleton className="mt-2 h-9 w-full" />
        </Card>
      ))}
    </div>
  );
}
