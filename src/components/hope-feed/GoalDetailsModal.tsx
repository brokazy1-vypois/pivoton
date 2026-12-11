import { useEffect, useMemo, useState } from "react";
import { Calendar, Loader2, Sparkles, Target } from "lucide-react";
import { HopeAttachedProductsWidget } from "@/components/hope-feed/HopeAttachedProductsWidget";
import {
  HopePostMediaRow,
  renderHopePostText,
  resolveHopePostCatalogProducts,
} from "@/components/hope-feed/HopePostMediaRow";
import { SubStepCard } from "@/components/hope-feed/SubStepCard";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { countVerifiedSteps } from "@/lib/goal-tracker-state";
import { cn } from "@/lib/utils";
import { ensureGoalMilestoneRoadmap, isStepUnlocked } from "@/services/hope-goals";
import type { GoalWithDetails } from "@/types/hope-goal";
import type { ErpInventoryItem } from "@/types/erp";

export interface GoalDetailsModalProps {
  goal: GoalWithDetails | null;
  catalog: ErpInventoryItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isOwnProfile?: boolean;
  onGoalUpdate?: (goal: GoalWithDetails) => void;
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function GoalDetailsModal({
  goal,
  catalog,
  open,
  onOpenChange,
  isOwnProfile = false,
  onGoalUpdate,
}: GoalDetailsModalProps) {
  const [activeGoal, setActiveGoal] = useState<GoalWithDetails | null>(goal);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    setActiveGoal(goal);
  }, [goal]);

  useEffect(() => {
    if (!open || !goal || !onGoalUpdate) return;
    if (goal.milestones.length > 0) return;

    let cancelled = false;
    setSeeding(true);
    void ensureGoalMilestoneRoadmap(goal).then((hydrated) => {
      if (cancelled) return;
      setActiveGoal(hydrated);
      onGoalUpdate(hydrated);
      setSeeding(false);
    });

    return () => {
      cancelled = true;
    };
  }, [open, goal, onGoalUpdate]);

  const displayGoal = activeGoal ?? goal;
  const post = displayGoal?.post ?? null;

  const milestones = useMemo(
    () =>
      [...(displayGoal?.milestones ?? [])].sort((a, b) => a.order_index - b.order_index),
    [displayGoal?.milestones],
  );

  const verifiedCount = displayGoal ? countVerifiedSteps(displayGoal) : 0;
  const totalSteps = milestones.length;
  const progressPct = totalSteps > 0 ? Math.round((verifiedCount / totalSteps) * 100) : 0;

  const attachedProducts = useMemo(() => {
    if (!post) return [];
    return resolveHopePostCatalogProducts(
      {
        content: post.content,
        marketplace_link: post.marketplace_link ?? null,
        marketplace_links: post.marketplace_links ?? [],
      },
      catalog,
    );
  }, [post, catalog]);

  const fullText = post ? renderHopePostText(post.content) : displayGoal?.title ?? "";

  const handleGoalPatch = (next: GoalWithDetails) => {
    setActiveGoal(next);
    onGoalUpdate?.(next);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="custom-scrollbar max-h-[90vh] max-w-2xl overflow-y-auto border-border/80 bg-[#0B1120]/95 backdrop-blur-sm">
        {displayGoal && (
          <>
            <DialogHeader>
              <div className="flex items-start gap-3 pr-8">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
                  <Target className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <DialogTitle className="text-left text-lg leading-snug">
                    Milestone execution roadmap
                  </DialogTitle>
                  <DialogDescription className="mt-1 text-left">
                    {displayGoal.title}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="space-y-6">
              <section className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-400">
                    <Sparkles className="h-3.5 w-3.5" />
                    AI step breakdown
                  </p>
                  <Badge
                    variant="outline"
                    className={cn(
                      "border-emerald-500/30",
                      verifiedCount === totalSteps && totalSteps > 0
                        ? "text-emerald-400"
                        : "text-muted-foreground",
                    )}
                  >
                    {verifiedCount}/{totalSteps} steps verified
                  </Badge>
                </div>
                <Progress value={progressPct} className="mt-3 h-2" />
                {displayGoal.guidance ? (
                  <p className="mt-3 text-sm leading-relaxed text-slate-300">
                    {displayGoal.guidance.instruction_text}
                  </p>
                ) : null}
              </section>

              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-emerald-400/90">
                  Micro-steps &amp; proof
                </h3>
                {seeding ? (
                  <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating actionable steps…
                  </div>
                ) : milestones.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No steps available for this goal yet.</p>
                ) : (
                  milestones.map((milestone, index) => (
                    <SubStepCard
                      key={milestone.id}
                      milestone={milestone}
                      stepNumber={index + 1}
                      unlocked={isStepUnlocked(milestones, index)}
                      isOwnProfile={isOwnProfile}
                      goal={displayGoal}
                      onGoalUpdate={handleGoalPatch}
                    />
                  ))
                )}
              </section>

              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-emerald-400/90">
                  Full hope content
                </h3>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground/95">
                  {fullText || "No description available."}
                </p>
              </section>

              <section className="grid gap-3 rounded-lg border border-border/60 bg-surface-2/30 p-4 sm:grid-cols-2">
                <div className="flex gap-2">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                      Original hope post
                    </p>
                    <p className="text-sm">{post ? formatDateTime(post.created_at) : "—"}</p>
                  </div>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    Logged as goal
                  </p>
                  <p className="text-sm">{formatDateTime(displayGoal.created_at)}</p>
                </div>
              </section>

              {post ? (
                <section>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-400/90">
                    Attached media
                  </h3>
                  <HopePostMediaRow
                    attachments={post.attachments ?? []}
                    imageUrls={post.image_urls ?? []}
                  />
                </section>
              ) : null}

              {attachedProducts.length > 0 ? (
                <section>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-400/90">
                    Linked products
                  </h3>
                  <HopeAttachedProductsWidget products={attachedProducts} hopePostId={goal.post_id} />
                </section>
              ) : null}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
