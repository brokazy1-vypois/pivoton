import { profileFromPost, getSeedUserProfile } from "@/data/seed-hope-posts";
import { deriveUserHandle } from "@/lib/user-handle";
import { fetchUserHopePosts } from "@/services/hope-posts";
import { fetchUserProfileAvatarMedia } from "@/services/profile-avatar";
import type { UserProfileView } from "@/types/user-profile";

export async function fetchUserProfile(userId: string): Promise<UserProfileView | null> {
  const [posts, seed, avatarMedia] = await Promise.all([
    fetchUserHopePosts(userId),
    Promise.resolve(getSeedUserProfile(userId)),
    fetchUserProfileAvatarMedia(userId),
  ]);

  if (posts.length === 0 && !seed) {
    return null;
  }

  const base = posts.length > 0 ? profileFromPost(posts[0]) : seed!;

  const joinDate =
    posts.length > 0
      ? posts.reduce((earliest, post) => {
          return new Date(post.created_at).getTime() < new Date(earliest).getTime()
            ? post.created_at
            : earliest;
        }, posts[0].created_at)
      : null;

  return {
    ...base,
    handle: deriveUserHandle(base.fullName, userId),
    joinDate,
    hopeCount: posts.length,
    avatarMedia,
  };
}
