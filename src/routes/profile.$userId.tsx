import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { HopePostCard } from "@/components/hope-feed/HopePostCard";
import { HopeImageMagnifierProvider } from "@/components/hope-feed/ImageCursorMagnifier";
import { UserProfileHeader } from "@/components/hope-feed/UserProfileHeader";
import { ProfileConnectionsPanel } from "@/components/connections/ProfileConnectionsPanel";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { groupCommentsByPost } from "@/lib/comment-tree";
import { fetchErpInventory } from "@/lib/pivoton-erp";
import { fetchHopeComments, fetchUserHopePosts } from "@/services/hope-posts";
import { fetchUserAvatarGlb } from "@/services/user-map-profiles";
import { fetchUserProfile } from "@/services/user-profiles";
import type { HopeComment, HopePost } from "@/types/hope-post";
import type { ProfileAvatarMedia } from "@/lib/profile-avatar-media";

type ProfileSearch = {
  postId?: string;
  tab?: "timeline" | "connections";
};

const FOCUS_HIGHLIGHT_MS = 4000;

export const Route = createFileRoute("/profile/$userId")({
  validateSearch: (search: Record<string, unknown>): ProfileSearch => ({
    postId: typeof search.postId === "string" ? search.postId : undefined,
    tab: search.tab === "connections" ? "connections" : "timeline",
  }),
  head: ({ params }) => ({
    meta: [
      { title: `Member Profile — Pivoton Hope Feed` },
      {
        name: "description",
        content: `View hopes posted by this Pivoton member.`,
      },
    ],
  }),
  component: UserProfilePage,
});

function UserProfilePage() {
  const { userId } = Route.useParams();
  const { postId: targetPostId, tab: profileTab } = Route.useSearch();
  const { user } = useAuth();
  const [posts, setPosts] = useState<HopePost[]>([]);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, HopeComment[]>>({});
  const [focusedPostId, setFocusedPostId] = useState<string | null>(targetPostId ?? null);
  const [avatarGlbUrl, setAvatarGlbUrl] = useState<string | null>(null);
  const [avatarMedia, setAvatarMedia] = useState<ProfileAvatarMedia | null>(null);

  const profileQuery = useQuery({
    queryKey: ["user-profile", userId],
    queryFn: () => fetchUserProfile(userId),
  });

  const timelineQuery = useQuery({
    queryKey: ["user-hopes", userId],
    queryFn: async () => {
      const [userPosts, comments] = await Promise.all([
        fetchUserHopePosts(userId),
        fetchHopeComments(),
      ]);
      return { posts: userPosts, commentsByPost: groupCommentsByPost(comments) };
    },
  });

  const catalogQuery = useQuery({
    queryKey: ["erp-inventory"],
    queryFn: fetchErpInventory,
    staleTime: 60_000,
  });

  const avatarGlbQuery = useQuery({
    queryKey: ["user-avatar-glb", userId],
    queryFn: () => fetchUserAvatarGlb(userId),
    enabled: Boolean(userId),
  });

  const profile = profileQuery.data ?? null;
  const catalog = catalogQuery.data?.items ?? [];
  const isLoading = profileQuery.isLoading || timelineQuery.isLoading;

  useEffect(() => {
    if (!timelineQuery.data) return;
    setPosts(timelineQuery.data.posts);
    setCommentsByPost(timelineQuery.data.commentsByPost);
  }, [timelineQuery.data]);

  useEffect(() => {
    setAvatarGlbUrl(avatarGlbQuery.data ?? null);
  }, [avatarGlbQuery.data]);

  useEffect(() => {
    setAvatarMedia(profile?.avatarMedia ?? null);
  }, [profile?.avatarMedia]);

  useEffect(() => {
    if (!targetPostId) {
      setFocusedPostId(null);
      return;
    }

    setFocusedPostId(targetPostId);
    const clearHighlight = window.setTimeout(() => {
      setFocusedPostId(null);
    }, FOCUS_HIGHLIGHT_MS);

    return () => window.clearTimeout(clearHighlight);
  }, [targetPostId]);

  useEffect(() => {
    if (!targetPostId || isLoading) return;

    const postExists = posts.some((post) => post.id === targetPostId);
    if (!postExists) return;

    const scrollTarget = document.getElementById(`post-${targetPostId}`);
    if (!scrollTarget) return;

    const frame = window.requestAnimationFrame(() => {
      scrollTarget.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [targetPostId, isLoading, posts]);

  const handleThreadLayoutChange = useCallback(() => {}, []);

  const handlePostUpdated = useCallback((updated: HopePost) => {
    setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  }, []);

  const handlePostDeleted = useCallback((postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  }, []);

  const handleAddComment = useCallback((postId: string, comment: HopeComment) => {
    setCommentsByPost((prev) => ({
      ...prev,
      [postId]: [...(prev[postId] ?? []), comment],
    }));
  }, []);

  const handleReplaceComment = useCallback(
    (postId: string, tempId: string, saved: HopeComment) => {
      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: (prev[postId] ?? []).map((c) => (c.id === tempId ? saved : c)),
      }));
    },
    [],
  );

  const handleRemoveComment = useCallback((postId: string, tempId: string) => {
    setCommentsByPost((prev) => ({
      ...prev,
      [postId]: (prev[postId] ?? []).filter((c) => c.id !== tempId),
    }));
  }, []);

  const handleAvatarGlbSaved = useCallback((url: string) => {
    setAvatarGlbUrl(url);
  }, []);

  const handleAvatarMediaSaved = useCallback((media: ProfileAvatarMedia) => {
    setAvatarMedia(media);
  }, []);

  const notFound = !isLoading && !profile;
  const isOwnProfile = user?.id === userId;
  const activeTab = profileTab ?? "timeline";

  return (
    <div className="mx-auto max-w-3xl px-5 py-16">
      <Button asChild variant="ghost" size="sm" className="mb-6 -ml-2">
        <Link to="/feed">
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to feed
        </Link>
      </Button>

      {isLoading && (
        <div className="space-y-6">
          <ProfileHeaderSkeleton />
          <PostSkeleton />
          <PostSkeleton />
        </div>
      )}

      {notFound && (
        <div className="panel p-8 text-center">
          <h1 className="text-xl font-semibold">Member not found</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This profile does not exist or has no posting history yet.
          </p>
          <Button asChild className="mt-6" variant="secondary">
            <Link to="/feed">Return to feed</Link>
          </Button>
        </div>
      )}

      {!isLoading && profile && (
        <>
          <UserProfileHeader
            profile={profile}
            isOwnProfile={isOwnProfile}
            avatarGlbUrl={avatarGlbUrl}
            avatarMedia={avatarMedia}
            onAvatarGlbSaved={handleAvatarGlbSaved}
            onAvatarMediaSaved={handleAvatarMediaSaved}
          />

          <div className="mt-8 inline-flex rounded-full border border-border bg-surface-2/50 p-1">
            <Link
              to="/profile/$userId"
              params={{ userId }}
              search={{ tab: "timeline", postId: targetPostId }}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm transition-colors",
                activeTab === "timeline"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Hope timeline
            </Link>
            {isOwnProfile && (
              <Link
                to="/profile/$userId"
                params={{ userId }}
                search={{ tab: "connections" }}
                className={cn(
                  "rounded-full px-4 py-1.5 text-sm transition-colors",
                  activeTab === "connections"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Connections
              </Link>
            )}
          </div>

          {activeTab === "connections" && isOwnProfile ? (
            <div className="mt-6">
              <h2 className="text-lg font-semibold">Connections</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Manage connected accounts and pending requests.
              </p>
              <div className="mt-6">
                <ProfileConnectionsPanel userId={userId} />
              </div>
            </div>
          ) : (
          <div className="mt-10">
            <h2 className="text-lg font-semibold">Hope timeline</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              All hopes posted by {profile.fullName}, newest first.
            </p>

            <HopeImageMagnifierProvider>
              <div className="mt-6 space-y-6">
                {posts.length === 0 ? (
                  <div className="panel p-8 text-center">
                    <p className="text-sm text-muted-foreground">
                      {profile.fullName} has not posted any hopes yet.
                    </p>
                  </div>
                ) : (
                  posts.map((post) => (
                    <HopePostCard
                      key={post.id}
                      post={post}
                      catalog={catalog}
                      catalogLoading={catalogQuery.isLoading}
                      comments={commentsByPost[post.id] ?? []}
                      isActive={false}
                      isFocused={post.id === focusedPostId}
                      currentUserId={user?.id ?? null}
                      onPostUpdated={handlePostUpdated}
                      onPostDeleted={handlePostDeleted}
                      onThreadLayoutChange={handleThreadLayoutChange}
                      onCommentAdded={(c) => handleAddComment(post.id, c)}
                      onCommentReplaced={(tempId, saved) =>
                        handleReplaceComment(post.id, tempId, saved)
                      }
                      onCommentRemoved={(tempId) => handleRemoveComment(post.id, tempId)}
                    />
                  ))
                )}
              </div>
            </HopeImageMagnifierProvider>
          </div>
          )}
        </>
      )}
    </div>
  );
}

function ProfileHeaderSkeleton() {
  return (
    <div className="panel flex gap-4 p-8">
      <Skeleton className="h-16 w-16 shrink-0 rounded-full" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-4 w-40" />
      </div>
    </div>
  );
}

function PostSkeleton() {
  return (
    <div className="panel space-y-4 p-7">
      <div className="flex items-center gap-3">
        <Skeleton className="h-8 w-8 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-40 w-full rounded-xl" />
    </div>
  );
}
