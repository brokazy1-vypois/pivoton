import { SponsorAdGlassShell } from "@/components/hope-feed/SponsorAdGlassShell";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface HopeThreadSponsorAdSkeletonProps {
  className?: string;
}

/** Skeleton for nested 2/3-width sponsor thread slot. */
export function HopeThreadSponsorAdSkeleton({ className }: HopeThreadSponsorAdSkeletonProps) {
  return (
    <div
      className={cn("relative ml-auto w-2/3 max-w-full", className)}
      aria-busy
      aria-label="Loading sponsor thread"
    >
      <SponsorAdGlassShell>
        <div className="p-3 sm:p-4">
        <div className="flex items-center gap-2">
          <Skeleton className="h-7 w-7 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-2.5 w-20" />
          </div>
          <Skeleton className="h-5 w-24 rounded-full" />
        </div>
        <Skeleton className="mt-3 aspect-[2/1] w-full rounded-md" />
        <Skeleton className="mt-2 h-3 w-full" />
        <Skeleton className="mt-1.5 h-3 w-4/5" />
        <div className="mt-3 flex gap-2">
          <Skeleton className="h-8 flex-1 rounded-md" />
          <Skeleton className="h-8 flex-1 rounded-md" />
        </div>
        </div>
      </SponsorAdGlassShell>
    </div>
  );
}
