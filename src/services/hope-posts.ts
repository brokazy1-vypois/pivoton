import { generateSeedHopeComments } from "@/data/seed-hope-comments";
import { generateSeedHopePosts } from "@/data/seed-hope-posts";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import type { HopeComment, HopePost, HopeStatus } from "@/types/hope-post";

const LOCAL_POSTS_KEY = "pivoton-hope-posts";
const LOCAL_COMMENTS_KEY = "pivoton-hope-comments";
const LOCAL_SEED_KEY = "pivoton-hope-seeded-v2";

function readLocalPosts(): HopePost[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_POSTS_KEY);
    return raw ? (JSON.parse(raw) as HopePost[]) : [];
  } catch {
    return [];
  }
}

function writeLocalPosts(posts: HopePost[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOCAL_POSTS_KEY, JSON.stringify(posts));
}

function readLocalComments(): HopeComment[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_COMMENTS_KEY);
    return raw ? (JSON.parse(raw) as HopeComment[]) : [];
  } catch {
    return [];
  }
}

function writeLocalComments(comments: HopeComment[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOCAL_COMMENTS_KEY, JSON.stringify(comments));
}

function mapCommentRow(row: Record<string, unknown>): HopeComment {
  return {
    id: String(row.id),
    post_id: String(row.post_id),
    parent_id: row.parent_id ? String(row.parent_id) : null,
    user_id: String(row.user_id),
    author_name: String(row.author_name),
    author_avatar: row.author_avatar ? String(row.author_avatar) : null,
    job_role: row.job_role ? String(row.job_role) : null,
    content: String(row.content),
    created_at: String(row.created_at),
  };
}

function mapRow(row: Record<string, unknown>): HopePost {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    author_name: String(row.author_name),
    author_avatar: row.author_avatar ? String(row.author_avatar) : null,
    job_role: row.job_role ? String(row.job_role) : null,
    content: String(row.content),
    likes_count: Number(row.likes_count ?? 0),
    created_at: String(row.created_at),
    hope_status: (row.hope_status as HopeStatus | null) ?? null,
  };
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

function mergePosts(remote: HopePost[], local: HopePost[]): HopePost[] {
  const map = new Map<string, HopePost>();
  for (const post of remote) map.set(post.id, post);
  for (const post of local) map.set(post.id, post);
  return Array.from(map.values()).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
}

function sortPosts(posts: HopePost[]): HopePost[] {
  return [...posts].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
}

/** Seeds localStorage with mock posts and comment threads when data is missing. */
export async function seedHopePostsIfEmpty(): Promise<void> {
  if (typeof window === "undefined") return;

  let local = readLocalPosts();
  let localComments = readLocalComments();

  const supabase = getSupabase();
  if (supabase) {
    const { count, error } = await supabase
      .from("hope_posts")
      .select("*", { count: "exact", head: true });

    if (!error && count && count > 0) {
      localStorage.setItem(LOCAL_SEED_KEY, "1");
      return;
    }
  }

  const needsPosts = local.length < 15;
  const needsComments = localComments.length < 20;

  if (!needsPosts && !needsComments) {
    localStorage.setItem(LOCAL_SEED_KEY, "1");
    return;
  }

  if (needsPosts) {
    const seed = generateSeedHopePosts();
    const existingIds = new Set(local.map((p) => p.id));
    local = sortPosts([...local, ...seed.filter((p) => !existingIds.has(p.id))]);
    writeLocalPosts(local);
  }

  if (needsComments) {
    const commentSeed = generateSeedHopeComments();
    const existingCommentIds = new Set(localComments.map((c) => c.id));
    localComments = [
      ...localComments,
      ...commentSeed.filter((c) => !existingCommentIds.has(c.id)),
    ];
    writeLocalComments(localComments);
  }

  localStorage.setItem(LOCAL_SEED_KEY, "1");
}

export async function fetchHopePosts(): Promise<HopePost[]> {
  await seedHopePostsIfEmpty();

  const local = readLocalPosts();
  const supabase = getSupabase();

  if (supabase) {
    const { data, error } = await supabase
      .from("hope_posts")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      return mergePosts(data.map(mapRow), local);
    }
  }

  return sortPosts(local);
}

export async function fetchUserHopePosts(userId: string): Promise<HopePost[]> {
  const all = await fetchHopePosts();
  return all.filter((p) => p.user_id === userId);
}

export async function fetchHopeComments(): Promise<HopeComment[]> {
  await seedHopePostsIfEmpty();

  const local = readLocalComments();
  const supabase = getSupabase();

  if (supabase) {
    const { data, error } = await supabase
      .from("hope_comments")
      .select("*")
      .order("created_at", { ascending: true });

    if (!error && data && data.length > 0) {
      const remote = data.map(mapCommentRow);
      const map = new Map<string, HopeComment>();
      for (const c of remote) map.set(c.id, c);
      for (const c of local) map.set(c.id, c);
      return Array.from(map.values()).sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
      );
    }
  }

  return local.sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  );
}

export async function createHopeComment(input: {
  post_id: string;
  parent_id: string | null;
  user_id: string;
  author_name: string;
  author_avatar: string | null;
  job_role?: string | null;
  content: string;
}): Promise<HopeComment> {
  const id = `local-c-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const supabase = getSupabase();

  if (supabase && isUuid(input.user_id)) {
    const { data, error } = await supabase
      .from("hope_comments")
      .insert({
        id,
        post_id: input.post_id,
        parent_id: input.parent_id,
        user_id: input.user_id,
        author_name: input.author_name,
        author_avatar: input.author_avatar,
        job_role: input.job_role ?? null,
        content: input.content,
      })
      .select("*")
      .single();

    if (!error && data) {
      const saved = mapCommentRow(data);
      const local = readLocalComments();
      local.push(saved);
      writeLocalComments(local);
      return saved;
    }
  }

  const comment: HopeComment = {
    id,
    post_id: input.post_id,
    parent_id: input.parent_id,
    user_id: input.user_id,
    author_name: input.author_name,
    author_avatar: input.author_avatar,
    job_role: input.job_role ?? null,
    content: input.content,
    created_at: new Date().toISOString(),
  };

  const comments = readLocalComments();
  comments.push(comment);
  writeLocalComments(comments);
  return comment;
}

export async function createHopePost(input: {
  user_id: string;
  author_name: string;
  author_avatar: string | null;
  job_role?: string | null;
  content: string;
}): Promise<HopePost> {
  const supabase = getSupabase();

  if (supabase && isUuid(input.user_id)) {
    const { data, error } = await supabase
      .from("hope_posts")
      .insert({
        user_id: input.user_id,
        author_name: input.author_name,
        author_avatar: input.author_avatar,
        job_role: input.job_role ?? null,
        content: input.content,
        likes_count: 0,
      })
      .select("*")
      .single();

    if (!error && data) {
      return mapRow(data);
    }
  }

  const post: HopePost = {
    id: `local-${Date.now()}`,
    user_id: input.user_id,
    author_name: input.author_name,
    author_avatar: input.author_avatar,
    job_role: input.job_role ?? null,
    content: input.content,
    likes_count: 0,
    created_at: new Date().toISOString(),
  };

  const posts = readLocalPosts();
  posts.unshift(post);
  writeLocalPosts(posts);
  return post;
}

export function getStorageMode(): "supabase" | "local" {
  return isSupabaseConfigured ? "supabase" : "local";
}
