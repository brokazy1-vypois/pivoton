import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ChevronDown, ChevronUp, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { HopeCommentSpotlightThread } from "@/components/hope-feed/HopeCommentSpotlightThread";
import { UserAvatar } from "@/components/profile/UserAvatar";
import {
  createSponsorAdComment,
  readSponsorAdComments,
} from "@/services/hope-sponsor-ad-comments";
import { getLatestHopeComment } from "@/lib/comment-tree";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import type { HopeComment } from "@/types/hope-post";

interface SponsorAdCommentsContextValue {
  comments: HopeComment[];
  expanded: boolean;
  toggleExpanded: () => void;
  panelId: string;
}

const SponsorAdCommentsContext = createContext<SponsorAdCommentsContextValue | null>(null);

function useSponsorAdCommentsContext(): SponsorAdCommentsContextValue {
  const ctx = useContext(SponsorAdCommentsContext);
  if (!ctx) {
    throw new Error("Sponsor ad comment components must be used within HopeSponsorAdCommentsProvider");
  }
  return ctx;
}

interface HopeSponsorAdCommentsProviderProps {
  postId: string;
  campaignId: string;
  onLayoutChange?: () => void;
  children: ReactNode;
}

export function HopeSponsorAdCommentsProvider({
  postId,
  campaignId,
  onLayoutChange,
  children,
}: HopeSponsorAdCommentsProviderProps) {
  const { user } = useAuth();
  const [comments, setComments] = useState<HopeComment[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();

  useEffect(() => {
    setComments(readSponsorAdComments(postId, campaignId));
  }, [postId, campaignId]);

  const notifyLayout = useCallback(() => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => onLayoutChange?.());
    });
  }, [onLayoutChange]);

  const submitComment = useCallback(
    async (content: string, parentId: string | null) => {
      if (!user) return;

      const tempId = `temp-ad-c-${Date.now()}`;
      const optimistic: HopeComment = {
        id: tempId,
        post_id: `sponsor-ad:${postId}:${campaignId}`,
        parent_id: parentId,
        user_id: user.id,
        author_name: user.fullName,
        author_avatar: user.avatar,
        job_role: user.role ?? null,
        content,
        created_at: new Date().toISOString(),
      };

      setExpanded(true);
      setComments((prev) => [...prev, optimistic]);
      notifyLayout();

      setIsSubmitting(true);
      try {
        const saved = await createSponsorAdComment({
          postId,
          campaignId,
          parent_id: parentId,
          user_id: user.id,
          author_name: user.fullName,
          author_avatar: user.avatar,
          job_role: user.role ?? null,
          content,
        });
        setComments((prev) => prev.map((c) => (c.id === tempId ? saved : c)));
      } catch {
        setComments((prev) => prev.filter((c) => c.id !== tempId));
        toast.error("Failed to post comment on sponsor ad");
      } finally {
        setIsSubmitting(false);
      }
    },
    [campaignId, notifyLayout, postId, user],
  );

  const panelRef = useRef<HTMLDivElement>(null);

  const toggleExpanded = useCallback(() => {
    setExpanded((open) => {
      const next = !open;
      notifyLayout();
      if (next) {
        requestAnimationFrame(() => {
          panelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
      }
      return next;
    });
  }, [notifyLayout]);

  return (
    <SponsorAdCommentsContext.Provider
      value={{ comments, expanded, toggleExpanded, panelId }}
    >
      <SponsorAdCommentsInner
        panelRef={panelRef}
        isSubmitting={isSubmitting}
        submitComment={submitComment}
        onLayoutChange={notifyLayout}
      >
        {children}
      </SponsorAdCommentsInner>
    </SponsorAdCommentsContext.Provider>
  );
}

function SponsorAdCommentsInner({
  children,
  panelRef,
  isSubmitting,
  submitComment,
  onLayoutChange,
}: {
  children: ReactNode;
  panelRef: React.RefObject<HTMLDivElement | null>;
  isSubmitting: boolean;
  submitComment: (content: string, parentId: string | null) => Promise<void>;
  onLayoutChange: () => void;
}) {
  const { comments, expanded, toggleExpanded, panelId } = useSponsorAdCommentsContext();

  return (
    <>
      {children}
      <div
        ref={panelRef}
        id={panelId}
        className={cn(
          "overflow-hidden transition-all duration-300 ease-in-out",
          expanded ? "max-h-[2400px] opacity-100" : "max-h-0 opacity-0",
        )}
        aria-hidden={!expanded}
      >
        <div className="border-t border-white/10 px-3 pb-3 pt-3 sm:px-4 sm:pb-4">
          <HopeCommentSpotlightThread
            comments={comments}
            isSubmitting={isSubmitting}
            onSubmitComment={submitComment}
            onLayoutChange={onLayoutChange}
            sectionLabel="Sponsor ad comments"
            inputPlaceholder="Ask about this sponsor offer…"
            branchTone="sponsor"
            expandOnPost
          />
        </div>
      </div>
    </>
  );
}

/** Compact hint bar — default visible; toggles full comment panel. */
export function SponsorAdCommentHintBar({ className }: { className?: string }) {
  const { comments, expanded, toggleExpanded, panelId } = useSponsorAdCommentsContext();
  const latest = getLatestHopeComment(comments);
  const count = comments.length;

  const avatar =
    latest?.author_avatar ??
    (latest?.author_name
      ? latest.author_name
          .split(" ")
          .map((n) => n[0])
          .join("")
      : "?");

  const preview = latest?.content?.trim() ?? "";
  const snippet =
    preview.length > 72 ? `${preview.slice(0, 71)}…` : preview || "Ask about this sponsor offer…";

  return (
    <button
      type="button"
      onClick={toggleExpanded}
      aria-expanded={expanded}
      aria-controls={panelId}
      className={cn(
        "flex w-full items-center gap-2 rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-2 text-left",
        "backdrop-blur-md transition-colors hover:border-white/25 hover:bg-white/[0.09]",
        "shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]",
        className,
      )}
    >
      {latest ? (
        <UserAvatar
          userId={latest.user_id}
          initials={avatar}
          className="h-7 w-7 shrink-0 text-[10px]"
        />
      ) : (
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 text-muted-foreground">
          <MessageCircle className="h-3.5 w-3.5" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[10px] font-semibold text-white/95">
          {latest ? latest.author_name : "Sponsor ad comments"}
        </span>
        <span className="block truncate text-[10px] leading-snug text-slate-300/85">{snippet}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-0.5 text-[9px] text-amber-200/90">
        {count > 0 ? (
          <span>{expanded ? "Hide" : count === 1 ? "1 comment" : `${count} comments`}</span>
        ) : (
          <span>View comments</span>
        )}
        {expanded ? (
          <ChevronUp className="h-3.5 w-3.5" aria-hidden />
        ) : (
          <ChevronDown className="h-3.5 w-3.5" aria-hidden />
        )}
      </span>
    </button>
  );
}
