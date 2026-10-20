import { useCallback, useState } from "react";
import { toast } from "sonner";
import { HopeCommentSpotlightThread } from "@/components/hope-feed/HopeCommentSpotlightThread";
import { createHopeComment } from "@/services/hope-posts";
import { useAuth } from "@/context/AuthContext";
import type { HopeComment } from "@/types/hope-post";

interface HopeCommentThreadProps {
  postId: string;
  comments: HopeComment[];
  onCommentAdded: (comment: HopeComment) => void;
  onCommentReplaced: (tempId: string, saved: HopeComment) => void;
  onCommentRemoved: (tempId: string) => void;
  onLayoutChange?: () => void;
}

/** Hope post comment thread — latest-comment spotlight with full expand. */
export function HopeCommentThread({
  postId,
  comments,
  onCommentAdded,
  onCommentReplaced,
  onCommentRemoved,
  onLayoutChange,
}: HopeCommentThreadProps) {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitComment = useCallback(
    async (content: string, parentId: string | null) => {
      if (!user) return;

      const tempId = `temp-c-${Date.now()}`;
      const optimistic: HopeComment = {
        id: tempId,
        post_id: postId,
        parent_id: parentId,
        user_id: user.id,
        author_name: user.fullName,
        author_avatar: user.avatar,
        job_role: user.role ?? null,
        content,
        created_at: new Date().toISOString(),
      };

      onCommentAdded(optimistic);
      onLayoutChange?.();

      setIsSubmitting(true);
      try {
        const saved = await createHopeComment({
          post_id: postId,
          parent_id: parentId,
          user_id: user.id,
          author_name: user.fullName,
          author_avatar: user.avatar,
          job_role: user.role ?? null,
          content,
        });
        onCommentReplaced(tempId, saved);
      } catch {
        onCommentRemoved(tempId);
        toast.error("Failed to post reply — try again");
      } finally {
        setIsSubmitting(false);
      }
    },
    [postId, user, onCommentAdded, onCommentReplaced, onCommentRemoved, onLayoutChange],
  );

  return (
    <div className="mt-6 border-t border-border pt-6">
      <HopeCommentSpotlightThread
        comments={comments}
        isSubmitting={isSubmitting}
        onSubmitComment={submitComment}
        onLayoutChange={onLayoutChange}
        inputPlaceholder="Write a reply to this hope…"
      />
    </div>
  );
}
