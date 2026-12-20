import { Skeleton } from "@/components/ui/skeleton";
import { FormSkeleton } from "@/components/shared/loading";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-7 w-44" />
        <Skeleton className="h-4 w-64" />
      </div>
      <FormSkeleton fields={2} />
    </div>
  );
}
