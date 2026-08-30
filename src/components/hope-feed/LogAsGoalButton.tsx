import { useState } from "react";
import { Loader2, Target } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatUnknownError } from "@/lib/utils";
import { convertHopePostToGoal } from "@/services/hope-goals";
import type { GoalWithDetails } from "@/types/hope-goal";
import type { HopePost } from "@/types/hope-post";

interface LogAsGoalButtonProps {
  post: HopePost;
  currentUserId?: string | null;
  attachedProductNames?: string[];
  existingGoal?: GoalWithDetails | null;
  onConverted?: (goal: GoalWithDetails) => void;
  onViewGoals?: () => void;
  className?: string;
}

export function LogAsGoalButton({
  post,
  currentUserId,
  attachedProductNames = [],
  existingGoal,
  onConverted,
  onViewGoals,
  className,
}: LogAsGoalButtonProps) {
  const [loading, setLoading] = useState(false);
  const isAuthor = Boolean(currentUserId && currentUserId === post.user_id);

  if (!isAuthor) return null;

  const handleConvert = async () => {
    if (!currentUserId || loading) return;

    if (existingGoal) {
      toast.info("This hope is already tracked as a goal.");
      onConverted?.(existingGoal);
      return;
    }

    setLoading(true);
    try {
      const goal = await convertHopePostToGoal({
        userId: currentUserId,
        post,
        attachedProductNames,
      });
      onConverted?.(goal);
      toast.success("Hope logged as a goal!", {
        description: "Your step chain is ready in Goal tracker.",
        action: onViewGoals
          ? {
              label: "View goals",
              onClick: onViewGoals,
            }
          : undefined,
      });
    } catch (error) {
      toast.error(formatUnknownError(error, "Could not convert this hope to a goal."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      type="button"
      variant={existingGoal ? "secondary" : "outline"}
      size="sm"
      className={className}
      disabled={loading}
      onClick={() => void handleConvert()}
    >
      {loading ? (
        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
      ) : (
        <Target className="mr-1.5 h-3.5 w-3.5" />
      )}
      {existingGoal ? "Goal tracked" : "Log as Goal"}
    </Button>
  );
}
