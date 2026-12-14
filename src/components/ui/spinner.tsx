import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export const Spinner = ({ className }: { className?: string }) => (
  <Loader2 className={cn("size-5 animate-spin text-brand-1", className)} aria-label="Loading" role="status" />
);

export const Skeleton = ({ className }: { className?: string }) => (
  <div aria-hidden className={cn("skeleton rounded-lg", className)} />
);

export function PageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <div className="space-y-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-2xl" />
    </div>
  );
}

export function FullScreenLoader() {
  return (
    <div className="grid min-h-dvh place-items-center bg-bg">
      <div className="flex flex-col items-center gap-4">
        <div className="relative size-14">
          <div className="absolute inset-0 rounded-full bg-brand-gradient opacity-25 blur-xl" />
          <Spinner className="relative size-14" />
        </div>
        <p className="text-sm text-muted">Loading your workspace…</p>
      </div>
    </div>
  );
}
