import { createFileRoute } from "@tanstack/react-router";
import { forwardRef, useCallback, useEffect, useMemo, useState } from "react";
import { Heart, MessageCircle, Phone, Send, Sparkle } from "lucide-react";
import { toast } from "sonner";
import { HopeCommentThread } from "@/components/hope-feed/HopeCommentThread";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { profileFromPost } from "@/data/seed-hope-posts";
import { useFeedScrollSpy } from "@/hooks/useFeedScrollSpy";
import { groupCommentsByPost } from "@/lib/comment-tree";
import { cn } from "@/lib/utils";
import {
  createHopePost,
  fetchHopeComments,
  fetchHopePosts,
} from "@/services/hope-posts";
import type { HopeComment, HopePost, HopeUserProfile } from "@/types/hope-post";

export const Route = createFileRoute("/feed")({
  head: () => ({
    meta: [
      { title: "Social Hope Feed — Pivoton Timeline" },
      {
        name: "description",
        content:
          "Post what you hope for and watch the thread branch. Pivoton renders every conversation as a tree diagram so long discussions stay readable.",
      },
      { property: "og:title", content: "Pivoton Social Hope Feed" },
      {
        property: "og:description",
        content: "Hope posts with tree-diagram comment threads, profiles, messaging and calling.",
      },
    ],
  }),
  component: Feed,
});

function formatTimeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

function formatHopeStatus(status: HopePost["hope_status"]): string | null {
  if (!status) return null;
  return status === "in_progress" ? "in progress" : status;
}

function Feed() {
  const { user, openAuthModal } = useAuth();
  const [draft, setDraft] = useState("");
  const [posts, setPosts] = useState<HopePost[]>([]);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, HopeComment[]>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isPosting, setIsPosting] = useState(false);
  const [layoutKey, setLayoutKey] = useState(0);

  const postIds = useMemo(() => posts.map((p) => p.id), [posts]);
  const { activePostId, setPostRef, refreshScrollSpy } = useFeedScrollSpy(postIds, layoutKey);

  const handleThreadLayoutChange = useCallback(() => {
    setLayoutKey((k) => k + 1);
    refreshScrollSpy();
  }, [refreshScrollSpy]);

  const activePost = useMemo(
    () => posts.find((p) => p.id === activePostId) ?? posts[0] ?? null,
    [posts, activePostId],
  );

  const activeProfile: HopeUserProfile | null = useMemo(
    () => (activePost ? profileFromPost(activePost) : null),
    [activePost],
  );

  const activePastHopes = useMemo(() => {
    if (!activePost) return [];
    return posts
      .filter((p) => p.user_id === activePost.user_id)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [posts, activePost]);

  const loadPosts = useCallback(async () => {
    setIsLoading(true);
    try {
      const [all, comments] = await Promise.all([fetchHopePosts(), fetchHopeComments()]);
      setPosts(all);
      setCommentsByPost(groupCommentsByPost(comments));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  const handleAddComment = useCallback(
    (postId: string, comment: HopeComment) => {
      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: [...(prev[postId] ?? []), comment],
      }));
      handleThreadLayoutChange();
    },
    [handleThreadLayoutChange],
  );

  const handleReplaceComment = useCallback((postId: string, tempId: string, saved: HopeComment) => {
    setCommentsByPost((prev) => ({
      ...prev,
      [postId]: (prev[postId] ?? []).map((c) => (c.id === tempId ? saved : c)),
    }));
  }, []);

  const handleRemoveComment = useCallback((postId: string, tempId: string) => {
    setCommentsByPost((prev) => ({
      ...prev,
      [postId]: (prev[postId] ?? []).filter((c) => c.id !== tempId),
    }));
  }, []);

  const handlePost = async () => {
    const content = draft.trim();
    if (!content) return;

    if (!user) {
      openAuthModal("Please sign in to post your hopes.");
      return;
    }

    setIsPosting(true);
    try {
      const post = await createHopePost({
        user_id: user.id,
        author_name: user.fullName,
        author_avatar: user.avatar,
        job_role: user.role ?? null,
        content,
      });
      setPosts((prev) => [post, ...prev]);
      setDraft("");
      toast.success("Hope posted to your timeline");
    } catch {
      toast.error("Failed to save your hope — try again");
    } finally {
      setIsPosting(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-12 gap-8 px-5 py-16">
      {/* Left — scrollable feed stream (~8 cols) */}
      <div className="col-span-12 lg:col-span-8">
        <h1 className="text-4xl font-semibold sm:text-5xl">Hope feed</h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
          Every post begins with an intention — "I want", "I hope". Replies branch off the trunk so
          the whole conversation reads like a diagram, not a wall.
        </p>

        <div className="panel mt-10 p-6">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="I hope…"
            className="min-h-24 resize-none border-0 bg-transparent p-0 shadow-none focus-visible:ring-0"
          />
          <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => toast("AI composer is a Premium feature")}
            >
              <Sparkle className="mr-1.5 h-3.5 w-3.5" /> Compose with AI
            </Button>
            <Button size="sm" disabled={!draft.trim() || isPosting} onClick={() => void handlePost()}>
              <Send className="mr-1.5 h-3.5 w-3.5" /> {isPosting ? "Posting…" : "Post"}
            </Button>
          </div>
        </div>

        <div className="mt-10 space-y-6">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading hopes…</p>
          ) : posts.length === 0 ? (
            <p className="panel p-6 text-sm text-muted-foreground">
              No hopes posted yet. Be the first to share an intention.
            </p>
          ) : (
            posts.map((post) => (
              <HopePostCard
                key={post.id}
                post={post}
                comments={commentsByPost[post.id] ?? []}
                ref={setPostRef(post.id)}
                isActive={post.id === activePostId}
                onThreadLayoutChange={handleThreadLayoutChange}
                onCommentAdded={(c) => handleAddComment(post.id, c)}
                onCommentReplaced={(tempId, saved) => handleReplaceComment(post.id, tempId, saved)}
                onCommentRemoved={(tempId) => handleRemoveComment(post.id, tempId)}
              />
            ))
          )}
        </div>
      </div>

      {/* Right — sticky sidebar (~4 cols) */}
      <aside className="col-span-12 lg:col-span-4">
        <div className="sticky top-24 h-fit space-y-6">
          <FeedProfileCard profile={activeProfile} hopeCount={activePastHopes.length} />
          <PastHopesCard hopes={activePastHopes} profileName={activeProfile?.fullName} />
        </div>
      </aside>
    </div>
  );
}

function FeedProfileCard({
  profile,
  hopeCount,
}: {
  profile: HopeUserProfile | null;
  hopeCount: number;
}) {
  if (!profile) {
    return (
      <div className="panel p-6">
        <p className="text-sm text-muted-foreground">Scroll the feed to preview a member profile.</p>
      </div>
    );
  }

  return (
    <div
      key={profile.id}
      className="panel p-6 transition-all duration-300 animate-in fade-in-0 slide-in-from-right-2"
    >
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
          {profile.avatar}
        </span>
        <div>
          <h2 className="text-sm font-semibold">{profile.fullName}</h2>
          <p className="text-xs text-muted-foreground">
            {profile.job_role} · {hopeCount} hopes logged
          </p>
        </div>
      </div>
      <div className="mt-5 grid gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => toast(`Messaging ${profile.fullName} coming soon`)}
        >
          <MessageCircle className="mr-1.5 h-3.5 w-3.5" /> Message
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => toast(`Calling ${profile.fullName} coming soon`)}
        >
          <Phone className="mr-1.5 h-3.5 w-3.5" /> Call
        </Button>
      </div>
    </div>
  );
}

function PastHopesCard({
  hopes,
  profileName,
}: {
  hopes: HopePost[];
  profileName?: string;
}) {
  return (
    <div
      key={profileName ?? "empty"}
      className="panel p-6 transition-all duration-300 animate-in fade-in-0 slide-in-from-right-2"
    >
      <h2 className="text-sm font-semibold">Past hopes</h2>
      {hopes.length === 0 ? (
        <p className="mt-4 text-xs text-muted-foreground">No posting history for this member.</p>
      ) : (
        <ul className="custom-scrollbar mt-4 max-h-[60vh] space-y-3 overflow-y-auto pr-1 text-xs leading-relaxed text-muted-foreground">
          {hopes.map((hope) => {
            const status = formatHopeStatus(hope.hope_status);
            return (
              <li key={hope.id}>
                {hope.content.length > 96 ? `${hope.content.slice(0, 96)}…` : hope.content}
                {status ? (
                  <span className="text-primary"> · {status}</span>
                ) : (
                  <span className="text-primary/70"> · {formatTimeAgo(hope.created_at)} ago</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

const HopePostCard = forwardRef<
  HTMLElement,
  {
    post: HopePost;
    comments: HopeComment[];
    isActive: boolean;
    onThreadLayoutChange: () => void;
    onCommentAdded: (comment: HopeComment) => void;
    onCommentReplaced: (tempId: string, saved: HopeComment) => void;
    onCommentRemoved: (tempId: string) => void;
  }
>(function HopePostCard(
  {
    post,
    comments,
    isActive,
    onThreadLayoutChange,
    onCommentAdded,
    onCommentReplaced,
    onCommentRemoved,
  },
  ref,
) {
  const avatar =
    post.author_avatar ??
    post.author_name
      .split(" ")
      .map((n) => n[0])
      .join("");

  const replyCount = comments.length;

  return (
    <article
      ref={ref}
      data-post-id={post.id}
      data-user-id={post.user_id}
      className={cn(
        "panel scroll-mt-28 p-7 transition-all duration-300",
        isActive && "ring-1 ring-primary/30",
      )}
    >
      <div className="flex items-center gap-2.5">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-xs font-semibold">
          {avatar}
        </span>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">{post.author_name}</span>
            {post.job_role && (
              <Badge variant="secondary" className="text-[10px]">
                {post.job_role}
              </Badge>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground">{formatTimeAgo(post.created_at)} ago</p>
        </div>
      </div>
      <p className="mt-4 text-[15px] leading-relaxed">{post.content}</p>
      <div className="mt-5 flex gap-1">
        <Button variant="ghost" size="sm" className="text-muted-foreground">
          <Heart className="mr-1.5 h-3.5 w-3.5" /> {post.likes_count}
        </Button>
        <Button variant="ghost" size="sm" className="text-muted-foreground">
          <MessageCircle className="mr-1.5 h-3.5 w-3.5" />
          {replyCount > 0 ? `${replyCount} replies` : "Reply"}
        </Button>
      </div>

      <HopeCommentThread
        postId={post.id}
        comments={comments}
        onCommentAdded={onCommentAdded}
        onCommentReplaced={onCommentReplaced}
        onCommentRemoved={onCommentRemoved}
        onLayoutChange={onThreadLayoutChange}
      />
    </article>
  );
});
