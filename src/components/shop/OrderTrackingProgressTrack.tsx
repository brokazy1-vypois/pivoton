import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ORDER_STATUS_STEPS } from "@/types/erp";
import { cn } from "@/lib/utils";

interface OrderTrackingProgressTrackProps {
  currentStepIndex: number;
  compact?: boolean;
}

export function OrderTrackingProgressTrack({
  currentStepIndex,
  compact,
}: OrderTrackingProgressTrackProps) {
  const totalSteps = ORDER_STATUS_STEPS.length;
  const segmentCount = Math.max(1, totalSteps - 1);
  const activeLinePercent = Math.min(100, (currentStepIndex / segmentCount) * 100);

  return (
    <div className={cn("relative", compact ? "mt-4" : "mt-6")}>
      <div
        className="pointer-events-none absolute bottom-5 left-4 top-4 w-px"
        aria-hidden
      >
        <div className="absolute inset-0 border-l border-dashed border-slate-600/70" />
        <div
          className="package-tracking-active-line absolute left-0 top-0 w-[3px] -translate-x-[1px] overflow-visible rounded-full"
          style={{ height: `${activeLinePercent}%` }}
        >
          <div className="package-tracking-siri-orb" />
          <div className="package-tracking-siri-wave" aria-hidden />
        </div>
      </div>

      <ul className="relative space-y-0">
        {ORDER_STATUS_STEPS.map((step, index) => {
          const complete = index <= currentStepIndex;
          const current = index === currentStepIndex;
          const future = index > currentStepIndex;

          return (
            <li key={step.key} className="flex gap-4 pb-6 last:pb-0">
              <div className="relative z-[1] flex w-8 shrink-0 justify-center pt-0.5">
                <div
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full border transition-colors",
                    complete && !future && "border-cyan-400/50 bg-emerald-500/15 text-emerald-300",
                    future && "border-slate-600/80 border-dashed bg-surface-2/80 text-muted-foreground",
                    current && "package-tracking-current-node border-cyan-300/80 text-white",
                  )}
                >
                  {complete ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <span className="text-xs">{index + 1}</span>
                  )}
                </div>
              </div>
              <div className="min-w-0 pb-1 pt-1">
                <p
                  className={cn(
                    "text-sm font-medium",
                    current && "text-cyan-200",
                    complete && !current && "text-foreground",
                    future && "text-muted-foreground",
                  )}
                >
                  {step.label}
                </p>
                {current && (
                  <Badge
                    variant="outline"
                    className="mt-2 border-cyan-400/40 bg-cyan-500/10 text-cyan-200"
                  >
                    Current
                  </Badge>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
