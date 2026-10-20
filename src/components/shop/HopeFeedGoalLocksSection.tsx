import { useNavigate } from "@tanstack/react-router";
import { Target } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import {
  formatHopeLockAbsolute,
  formatHopeLockRelativeTime,
} from "@/lib/hope-lock-time";
import { cn } from "@/lib/utils";
import type { HopeGoalLock } from "@/services/auto-shop-budget";

interface HopeFeedGoalLocksSectionProps {
  locks: HopeGoalLock[];
  eligibleByHopePostId?: Record<string, boolean>;
  onRequestUnlock: (lock: HopeGoalLock) => void;
  onFocusEligibleGoal?: (hopePostId: string) => void;
}

export function HopeFeedGoalLocksSection({
  locks,
  eligibleByHopePostId = {},
  onRequestUnlock,
  onFocusEligibleGoal,
}: HopeFeedGoalLocksSectionProps) {
  const navigate = useNavigate();
  const { user, openAuthModal } = useAuth();

  const navigateToPersonalHopePost = (postId: string) => {
    if (!user?.id) {
      openAuthModal("sign-in");
      toast.message("Sign in to view your personal hope timeline");
      return;
    }

    void navigate({
      to: "/profile/$userId",
      params: { userId: user.id },
      search: { tab: "timeline", postId },
      hash: `post-${postId}`,
    });
  };

  return (
    <div className="panel rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
      <div className="mb-4">
        <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-100">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" aria-hidden />
          <Target className="h-5 w-5 text-primary" />
          Hope Feed goal locks
        </h3>
        <p className="mt-1 text-xs text-slate-400">
          Locked budgets from Hope posts reserve spend until the agent schedules a placement.
        </p>
      </div>

      {locks.length === 0 ? (
        <p className="text-sm text-muted-foreground/80">
          No locks yet. Use the AI hint on a Hope post to link a goal here.
        </p>
      ) : (
        <ul className="space-y-3">
          {locks.map((lock) => {
            const lockedAt = lock.createdAt || new Date().toISOString();
            const relative = formatHopeLockRelativeTime(lockedAt);
            const absolute = formatHopeLockAbsolute(lockedAt);

            const isEligible = Boolean(eligibleByHopePostId[lock.hopePostId]);

            return (
              <li
                key={lock.hopePostId}
                className={cn(
                  "group flex flex-col gap-3 rounded-xl border bg-slate-900/80 p-4 transition-all sm:flex-row sm:items-center sm:justify-between",
                  isEligible
                    ? "animate-pulse border-emerald-500/80 shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:border-emerald-400"
                    : "border-slate-800 hover:border-slate-700",
                )}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (isEligible && onFocusEligibleGoal) {
                      onFocusEligibleGoal(lock.hopePostId);
                      return;
                    }
                    navigateToPersonalHopePost(lock.hopePostId);
                  }}
                  className="min-w-0 flex-1 cursor-pointer pr-0 text-left sm:pr-4"
                >
                  {isEligible ? (
                    <Badge className="mb-2 border border-emerald-500/40 bg-emerald-500/15 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-500/15">
                      ✨ Eligible to Unlock & Buy Today!
                    </Badge>
                  ) : null}
                  <p className="text-sm font-medium text-slate-200 transition-colors group-hover:text-emerald-400">
                    {lock.label}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                    <span className="font-mono text-slate-400">Post {lock.hopePostId}</span>
                    <span aria-hidden>•</span>
                    <span className="text-slate-400" title={absolute}>
                      {relative}
                    </span>
                    {isEligible ? (
                      <>
                        <span aria-hidden>•</span>
                        <span className="text-emerald-400">Tap to jump to scheduled card</span>
                      </>
                    ) : null}
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-3">
                  <Badge
                    variant="secondary"
                    className="border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-200"
                  >
                    ${lock.targetBudget.toFixed(2)} locked
                  </Badge>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    title="Unlock reserved budget"
                    className="border-red-500/20 bg-red-500/10 text-xs font-medium text-red-400 hover:bg-red-500/20 hover:text-red-300"
                    onClick={(event) => {
                      event.stopPropagation();
                      onRequestUnlock(lock);
                    }}
                  >
                    Unlock
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
