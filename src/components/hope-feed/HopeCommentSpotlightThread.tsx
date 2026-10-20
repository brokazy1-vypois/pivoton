import { useCallback, useState } from "react";
import { ChevronDown, ChevronUp, Loader2, MessageCircle, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import {
  buildCommentTree,
  latestCommentAsSpotlightTree,
} from "@/lib/comment-tree";
import {
  HopeCurvedBranchConnector,
  HopeCurvedReplyDraftConnector,
} from "@/components/hope-feed/HopeCurvedThreadBranch";
import { UserProfileLink } from "@/components/hope-feed/UserProfileLink";
import { UserAvatar } from "@/components/profile/UserAvatar";
import type { CommentNode, HopeComment } from "@/types/hope-post";

function formatTimeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

interface CommentInputFormProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onCancel?: () => void;
  onFocus?: () => void;
  placeholder?: string;
  submitLabel?: string;
  isSubmitting?: boolean;
  autoFocus?: boolean;
}

function CommentInputForm({
  value,
  onChange,
  onSubmit,
  onCancel,
  onFocus,
  placeholder = "Write a reply…",
  submitLabel = "Reply",
  isSubmitting = false,
  autoFocus = false,
}: CommentInputFormProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onSubmit();
    }
    if (e.key === "Escape" && onCancel) {
      onCancel();
    }
  };

  return (
    <div className="flex gap-2">
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        onFocus={onFocus}
        placeholder={placeholder}
        autoFocus={autoFocus}
        rows={2}
        className={cn(
          "min-h-[2.5rem] flex-1 resize-none rounded-lg border border-slate-700/50 bg-slate-900/80 px-3 py-2 text-sm",
          "text-foreground placeholder:text-muted-foreground",
          "focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/30",
        )}
      />
      <div className="flex shrink-0 flex-col gap-1">
        <Button
          size="sm"
          disabled={!value.trim() || isSubmitting}
          onClick={onSubmit}
          className="h-8"
        >
          {isSubmitting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <>
              <Send className="mr-1 h-3 w-3" />
              {submitLabel}
            </>
          )}
        </Button>
        {onCancel && (
          <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </div>
  );
}

function CommentHead({ node }: { node: CommentNode }) {
  const avatar =
    node.author_avatar ??
    node.author_name
      .split(" ")
      .map((n) => n[0])
      .join("");

  return (
    <div className="flex items-center gap-2">
      <UserProfileLink userId={node.user_id} className="hover:text-inherit">
        <UserAvatar userId={node.user_id} initials={avatar} className="h-7 w-7 text-[10px]" />
      </UserProfileLink>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <UserProfileLink userId={node.user_id} className="text-xs font-medium">
            {node.author_name}
          </UserProfileLink>
          {node.job_role && (
            <Badge variant="secondary" className="text-[9px]">
              {node.job_role}
            </Badge>
          )}
        </div>
        <span className="text-[10px] text-muted-foreground">
          {formatTimeAgo(node.created_at)} ago
        </span>
      </div>
    </div>
  );
}

interface CommentBranchProps {
  nodes: CommentNode[];
  depth?: number;
  branchTone: "hope" | "sponsor";
  replyingToId: string | null;
  replyDraft: string;
  isSubmitting: boolean;
  onReplyClick: (node: CommentNode) => void;
  onReplyDraftChange: (value: string) => void;
  onReplySubmit: (parentId: string, replyToName: string) => void;
  onReplyCancel: () => void;
}

function CommentBranch({
  nodes,
  depth = 0,
  branchTone,
  replyingToId,
  replyDraft,
  isSubmitting,
  onReplyClick,
  onReplyDraftChange,
  onReplySubmit,
  onReplyCancel,
}: CommentBranchProps) {
  if (nodes.length === 0) return null;

  return (
    <ul className={cn("relative space-y-4", depth > 0 && "mt-4 ml-1 pl-9")}>
      {nodes.map((node, i) => {
        const isLastSibling = i === nodes.length - 1;
        /** Vertical trunk only between siblings at this depth — not past last item or through empty space. */
        const continuesBelow = !isLastSibling;

        return (
        <li key={node.id} className="relative">
          {depth > 0 && (
            <HopeCurvedBranchConnector continuesBelow={continuesBelow} tone={branchTone} />
          )}
          <div className="rounded-lg border border-border/60 bg-surface-2/50 p-3.5">
            <CommentHead node={node} />
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{node.content}</p>
            <Button
              variant="ghost"
              size="sm"
              className="mt-2 h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => onReplyClick(node)}
            >
              <MessageCircle className="mr-1 h-3 w-3" />
              Reply
            </Button>
          </div>

          {replyingToId === node.id && (
            <div className="relative mt-3 ml-1 pl-9">
              <HopeCurvedReplyDraftConnector tone={branchTone} />
              <CommentInputForm
                value={replyDraft}
                onChange={onReplyDraftChange}
                onSubmit={() => onReplySubmit(node.id, node.author_name)}
                onCancel={onReplyCancel}
                placeholder={`Reply to @${node.author_name}…`}
                submitLabel="Reply"
                isSubmitting={isSubmitting}
                autoFocus
              />
            </div>
          )}

          {node.children.length > 0 && (
            <CommentBranch
              nodes={node.children}
              depth={depth + 1}
              branchTone={branchTone}
              replyingToId={replyingToId}
              replyDraft={replyDraft}
              isSubmitting={isSubmitting}
              onReplyClick={onReplyClick}
              onReplyDraftChange={onReplyDraftChange}
              onReplySubmit={onReplySubmit}
              onReplyCancel={onReplyCancel}
            />
          )}
        </li>
        );
      })}
    </ul>
  );
}

export interface HopeCommentSpotlightThreadProps {
  comments: HopeComment[];
  isSubmitting?: boolean;
  onSubmitComment: (content: string, parentId: string | null) => void | Promise<void>;
  onLayoutChange?: () => void;
  inputPlaceholder?: string;
  sectionLabel?: string;
  className?: string;
  /** When true, expands spotlight after posting */
  expandOnPost?: boolean;
  branchTone?: "hope" | "sponsor";
}

export function HopeCommentSpotlightThread({
  comments,
  isSubmitting = false,
  onSubmitComment,
  onLayoutChange,
  inputPlaceholder = "Write a reply…",
  sectionLabel,
  className,
  expandOnPost = true,
  branchTone = "hope",
}: HopeCommentSpotlightThreadProps) {
  const { user, openAuthModal } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [rootDraft, setRootDraft] = useState("");
  const [replyDraft, setReplyDraft] = useState("");

  const requireAuth = useCallback((): boolean => {
    if (!user) {
      openAuthModal("Please sign in to join the conversation.");
      return false;
    }
    return true;
  }, [user, openAuthModal]);

  const notifyLayout = useCallback(() => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => onLayoutChange?.());
    });
  }, [onLayoutChange]);

  const submitComment = useCallback(
    async (rawContent: string, parentId: string | null) => {
      if (!requireAuth()) return;
      const content = rawContent.trim();
      if (!content) return;

      if (expandOnPost) setExpanded(true);
      setRootDraft("");
      setReplyDraft("");
      setReplyingToId(null);
      notifyLayout();
      await onSubmitComment(content, parentId);
    },
    [requireAuth, onSubmitComment, notifyLayout, expandOnPost],
  );

  const handleRootSubmit = () => {
    if (!requireAuth()) return;
    void submitComment(rootDraft, null);
  };

  const handleReplyClick = (node: CommentNode) => {
    if (!requireAuth()) return;
    setExpanded(true);
    setReplyingToId(node.id);
    setReplyDraft(`@${node.author_name} `);
    notifyLayout();
  };

  const handleReplySubmit = (parentId: string) => {
    void submitComment(replyDraft, parentId);
  };

  const handleReplyCancel = () => {
    setReplyingToId(null);
    setReplyDraft("");
    notifyLayout();
  };

  const fullTree = buildCommentTree(comments);
  const totalCount = comments.length;
  const canExpand = totalCount > 1;
  const displayTree =
    expanded || !canExpand ? fullTree : latestCommentAsSpotlightTree(comments);

  const handleToggle = () => {
    setExpanded((v) => !v);
    notifyLayout();
  };

  return (
    <div className={cn("transition-all duration-300", className)}>
      {sectionLabel ? (
        <p className="mb-3 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          {sectionLabel}
        </p>
      ) : null}

      {comments.length > 0 && (
        <>
          <CommentBranch
            nodes={displayTree}
            branchTone={branchTone}
            replyingToId={replyingToId}
            replyDraft={replyDraft}
            isSubmitting={isSubmitting}
            onReplyClick={handleReplyClick}
            onReplyDraftChange={setReplyDraft}
            onReplySubmit={handleReplySubmit}
            onReplyCancel={handleReplyCancel}
          />

          {canExpand && (
            <div className="mt-4 flex items-center gap-2">
              {!expanded ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 text-xs text-muted-foreground hover:text-foreground"
                  onClick={handleToggle}
                >
                  View all {totalCount} comments
                  <ChevronDown className="ml-1 h-3 w-3" />
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 text-xs text-muted-foreground hover:text-foreground"
                  onClick={handleToggle}
                >
                  <ChevronUp className="mr-1.5 h-3.5 w-3.5" />
                  Collapse comments
                </Button>
              )}
            </div>
          )}
        </>
      )}

      <div className={cn(comments.length > 0 && "mt-5")}>
        <CommentInputForm
          value={rootDraft}
          onChange={setRootDraft}
          onSubmit={handleRootSubmit}
          onFocus={() => requireAuth()}
          placeholder={inputPlaceholder}
          submitLabel="Reply"
          isSubmitting={isSubmitting && !replyingToId}
        />
        {!user && (
          <button
            type="button"
            className="mt-2 w-full text-left text-xs text-muted-foreground hover:text-foreground"
            onClick={() => requireAuth()}
          >
            Sign in to comment
          </button>
        )}
      </div>
    </div>
  );
}
