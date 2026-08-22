import { generateSeedHopeComments } from "@/data/seed-hope-comments";
import { generateSeedHopePosts } from "@/data/seed-hope-posts";
import { imageUrlsFromAttachments, parseHopeAttachments } from "@/lib/hope-attachment-utils";
import { enrichHopePostsWithMedia } from "@/lib/hope-post-media";
import { parseMarketplaceLinksFromRow } from "@/lib/hope-post-marketplace";
import { extractMarketplaceLink, extractMarketplaceLinks } from "@/lib/shop-link-parser";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import type { HopeComment, HopePost, HopePostAttachment, HopeStatus } from "@/types/hope-post";

const LOCAL_POSTS_KEY = "pivoton-hope-posts";
const LOCAL_COMMENTS_KEY = "pivoton-hope-comments";
const LOCAL_SEED_KEY = "pivoton-hope-seeded-v2";
const LOCAL_ATTACHMENT_BLOBS_KEY = "pivoton-hope-attachment-blobs";
/** Optimistic posts while Supabase insert/sync is in flight — survives hard refresh. */
const LOCAL_PENDING_POSTS_KEY = "pivoton-hope-posts-pending";
const INLINE_ATTACHMENT_URL_PREFIX = "inline://";

function readAttachmentBlobs(): Record<string, HopePostAttachment[]> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(LOCAL_ATTACHMENT_BLOBS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, HopePostAttachment[]>) : {};
  } catch {
    return {};
  }
}

function writeAttachmentBlobs(blobs: Record<string, HopePostAttachment[]>) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_ATTACHMENT_BLOBS_KEY, JSON.stringify(blobs));
  } catch {
    const ids = Object.keys(blobs);
    if (ids.length <= 1) return;
    const trimmed = { [ids[ids.length - 1]]: blobs[ids[ids.length - 1]] };
    try {
      localStorage.setItem(LOCAL_ATTACHMENT_BLOBS_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore — attachments may not survive reload when storage is full.
    }
  }
}

function hasInlineAttachments(attachments?: HopePostAttachment[]): boolean {
  return Boolean(attachments?.some((attachment) => attachment.url.startsWith("data:")));
}

function isInlinePlaceholderUrl(url: string): boolean {
  return url.startsWith(INLINE_ATTACHMENT_URL_PREFIX);
}

function isPersistableAttachmentUrl(url: string): boolean {
  return url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:");
}

function mergeAttachmentLists(
  ...lists: (HopePostAttachment[] | undefined)[]
): HopePostAttachment[] | undefined {
  const byUrl = new Map<string, HopePostAttachment>();

  for (const list of lists) {
    if (!list?.length) continue;
    for (const attachment of list) {
      if (isInlinePlaceholderUrl(attachment.url)) continue;
      byUrl.set(attachment.url, attachment);
    }
  }

  const merged = Array.from(byUrl.values());
  return merged.length > 0 ? merged : undefined;
}

function withDerivedImageUrls(post: HopePost): HopePost {
  const attachments = post.attachments;
  const fromAttachments = attachments ? imageUrlsFromAttachments(attachments) : [];
  const image_urls =
    fromAttachments.length > 0
      ? fromAttachments
      : post.image_urls?.filter((url) => isPersistableAttachmentUrl(url));

  return {
    ...post,
    attachments: attachments?.length ? attachments : undefined,
    image_urls: image_urls?.length ? image_urls : undefined,
  };
}

function hydrateLocalPost(post: HopePost): HopePost {
  if (!post.attachments?.length) return withDerivedImageUrls(post);

  const blobs = readAttachmentBlobs();
  const blobAttachments = blobs[post.id];
  if (blobAttachments?.length) {
    return withDerivedImageUrls({
      ...post,
      attachments: blobAttachments,
    });
  }

  const resolved = post.attachments.filter((attachment) => !isInlinePlaceholderUrl(attachment.url));
  if (resolved.length > 0) {
    return withDerivedImageUrls({ ...post, attachments: resolved });
  }

  // Keep metadata rather than dropping attachments when blob sidecar is missing.
  return withDerivedImageUrls(post);
}

function postForLocalStorage(post: HopePost): HopePost {
  const normalized = withDerivedImageUrls(post);
  if (!hasInlineAttachments(normalized.attachments)) return normalized;

  const blobs = readAttachmentBlobs();
  blobs[normalized.id] = normalized.attachments!;
  writeAttachmentBlobs(blobs);

  return {
    ...normalized,
    attachments: normalized.attachments!.map((attachment) =>
      attachment.url.startsWith("data:")
        ? {
            ...attachment,
            url: `${INLINE_ATTACHMENT_URL_PREFIX}${normalized.id}/${encodeURIComponent(attachment.file_name)}`,
          }
        : attachment,
    ),
    image_urls: normalized.image_urls?.filter((url) => !url.startsWith("data:")),
  };
}

function writeLocalPosts(posts: HopePost[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOCAL_POSTS_KEY, JSON.stringify(posts));
}

function writeLocalPostsSafe(posts: HopePost[]) {
  if (typeof window === "undefined") return;

  const slimPosts = posts.map(postForLocalStorage);

  try {
    writeLocalPosts(slimPosts);
    return;
  } catch {
    const withoutAttachments = slimPosts.map((post) => ({
      ...post,
      attachments: post.attachments?.filter((attachment) => !attachment.url.startsWith("data:")),
      image_urls: post.image_urls?.filter((url) => !url.startsWith("data:")),
    }));
    try {
      writeLocalPosts(withoutAttachments);
    } catch {
      // Post still appears in-session via React state even if persistence fails.
    }
  }
}

function readPendingPosts(): HopePost[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_PENDING_POSTS_KEY);
    const posts = raw ? (JSON.parse(raw) as HopePost[]) : [];
    return posts.map(hydrateLocalPost);
  } catch {
    return [];
  }
}

function writePendingPosts(posts: HopePost[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_PENDING_POSTS_KEY, JSON.stringify(posts.map(postForLocalStorage)));
  } catch {
    // Best-effort optimistic cache only.
  }
}

function stagePendingHopePost(post: HopePost) {
  const pending = readPendingPosts().filter((entry) => entry.id !== post.id);
  pending.unshift(post);
  writePendingPosts(pending);
}

function clearPendingHopePost(postId: string) {
  const pending = readPendingPosts().filter((entry) => entry.id !== postId);
  writePendingPosts(pending);
}

function syncLocalPostsCache(posts: HopePost[]) {
  writeLocalPostsSafe(posts);
}

function persistLocalPost(post: HopePost) {
  replaceLocalPost(withDerivedImageUrls(post));
}

function replaceLocalPost(post: HopePost) {
  const posts = readLocalPosts();
  const normalized = withDerivedImageUrls(post);
  const index = posts.findIndex((entry) => entry.id === normalized.id);
  if (index >= 0) posts[index] = normalized;
  else posts.unshift(normalized);
  writeLocalPostsSafe(posts);
}

function deleteLocalPost(postId: string) {
  const posts = readLocalPosts().filter((entry) => entry.id !== postId);
  writeLocalPostsSafe(posts);

  const blobs = readAttachmentBlobs();
  if (blobs[postId]) {
    delete blobs[postId];
    writeAttachmentBlobs(blobs);
  }
}

function readLocalPosts(): HopePost[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_POSTS_KEY);
    const posts = raw ? (JSON.parse(raw) as HopePost[]) : [];
    return posts.map(hydrateLocalPost);
  } catch {
    return [];
  }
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
  const attachments = parseHopeAttachments(row.attachments);
  const legacyImages = Array.isArray(row.image_urls) ? (row.image_urls as string[]) : [];
  const image_urls =
    imageUrlsFromAttachments(attachments).length > 0
      ? imageUrlsFromAttachments(attachments)
      : legacyImages.length > 0
        ? legacyImages
        : undefined;

  return {
    id: String(row.id),
    user_id: String(row.user_id),
    author_name: String(row.author_name),
    author_avatar: row.author_avatar ? String(row.author_avatar) : null,
    job_role: row.job_role ? String(row.job_role) : null,
    content: String(row.content),
    likes_count: Number(row.likes_count ?? 0),
    created_at: String(row.created_at),
    edited_at: row.edited_at ? String(row.edited_at) : null,
    hope_status: (row.hope_status as HopeStatus | null) ?? null,
    attachments: attachments.length > 0 ? attachments : undefined,
    marketplace_link: row.marketplace_link ? String(row.marketplace_link) : null,
    marketplace_links: parseMarketplaceLinksFromRow(row),
    image_urls,
  };
}

function resolveMarketplaceFields(input: {
  content: string;
  marketplace_link?: string | null;
  marketplace_links?: string[];
}) {
  const marketplace_links =
    input.marketplace_links && input.marketplace_links.length > 0
      ? input.marketplace_links
      : extractMarketplaceLinks(input.content);
  const marketplace_link =
    input.marketplace_link ?? marketplace_links[0] ?? extractMarketplaceLink(input.content);

  return {
    marketplace_links,
    marketplace_link,
  };
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

function mergeHopePost(remote: HopePost, local: HopePost): HopePost {
  const attachments = mergeAttachmentLists(remote.attachments, local.attachments);
  const remoteLinks = remote.marketplace_links ?? [];
  const localLinks = local.marketplace_links ?? [];
  const marketplace_links = localLinks.length >= remoteLinks.length ? localLinks : remoteLinks;
  const remoteEdited = remote.edited_at ? new Date(remote.edited_at).getTime() : 0;
  const localEdited = local.edited_at ? new Date(local.edited_at).getTime() : 0;
  const preferLocalContent = localEdited >= remoteEdited;

  return withDerivedImageUrls({
    ...remote,
    ...local,
    content: preferLocalContent ? local.content : remote.content,
    edited_at: localEdited >= remoteEdited ? local.edited_at ?? remote.edited_at : remote.edited_at,
    attachments,
    marketplace_links: marketplace_links.length > 0 ? marketplace_links : undefined,
    marketplace_link: local.marketplace_link ?? remote.marketplace_link,
  });
}

function mergePosts(remote: HopePost[], local: HopePost[]): HopePost[] {
  const map = new Map<string, HopePost>();
  for (const post of remote) map.set(post.id, withDerivedImageUrls(post));
  for (const post of local) {
    const existing = map.get(post.id);
    map.set(post.id, existing ? mergeHopePost(existing, post) : withDerivedImageUrls(post));
  }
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
    writeLocalPostsSafe(local);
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

const HOPE_POSTS_FULL_SELECT =
  "id, user_id, author_name, author_avatar, job_role, content, likes_count, created_at, edited_at, hope_status, attachments, marketplace_link, marketplace_links, image_urls";

async function fetchHopePostsFromSupabase(
  supabase: NonNullable<ReturnType<typeof getSupabase>>,
): Promise<HopePost[] | null> {
  const full = await supabase
    .from("hope_posts")
    .select(HOPE_POSTS_FULL_SELECT)
    .order("created_at", { ascending: false });

  if (!full.error && full.data) {
    return full.data.map(mapRow);
  }

  if (!isSchemaMismatchError(full.error)) {
    return null;
  }

  const fallback = await supabase
    .from("hope_posts")
    .select("*")
    .order("created_at", { ascending: false });

  if (!fallback.error && fallback.data) {
    return fallback.data.map(mapRow);
  }

  return null;
}

export async function fetchHopePosts(): Promise<HopePost[]> {
  await seedHopePostsIfEmpty();

  const local = readLocalPosts();
  const pending = readPendingPosts();
  const supabase = getSupabase();

  const remote = supabase ? await fetchHopePostsFromSupabase(supabase) : null;
  const merged = mergePosts(remote ?? [], [...local, ...pending]);
  const enriched = enrichHopePostsWithMedia(sortPosts(merged));

  for (const post of enriched) {
    clearPendingHopePost(post.id);
  }

  syncLocalPostsCache(enriched);
  return enriched;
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

function isSchemaMismatchError(error: { message?: string; code?: string } | null): boolean {
  if (!error) return false;
  const msg = (error.message ?? "").toLowerCase();
  return (
    error.code === "PGRST204" ||
    error.code === "42P01" ||
    msg.includes("schema cache") ||
    msg.includes("could not find the table") ||
    msg.includes("does not exist") ||
    msg.includes("column")
  );
}

async function tryPersistAttachmentsToSupabase(
  supabase: NonNullable<ReturnType<typeof getSupabase>>,
  postId: string,
  payload: {
    attachments: HopePostAttachment[];
    marketplace_link: string | null;
    marketplace_links: string[];
  },
): Promise<void> {
  if (payload.attachments.length === 0) return;

  await supabase
    .from("hope_posts")
    .update({
      attachments: payload.attachments,
      marketplace_link: payload.marketplace_link,
      marketplace_links: payload.marketplace_links,
    })
    .eq("id", postId);
}

function buildSavedHopePost(
  row: Record<string, unknown>,
  attachments: HopePostAttachment[],
  marketplace_link: string | null,
  marketplace_links: string[],
  edited_at?: string | null,
): HopePost {
  const mapped = mapRow(row);
  const mergedAttachments = mergeAttachmentLists(mapped.attachments, attachments) ?? attachments;
  return withDerivedImageUrls({
    ...mapped,
    attachments: mergedAttachments,
    marketplace_link,
    marketplace_links: marketplace_links.length > 0 ? marketplace_links : undefined,
    edited_at: edited_at ?? mapped.edited_at,
  });
}
function buildLocalHopePost(input: {
  user_id: string;
  author_name: string;
  author_avatar: string | null;
  job_role?: string | null;
  content: string;
  attachments: HopePostAttachment[];
  marketplace_link: string | null;
  marketplace_links: string[];
}): HopePost {
  return withDerivedImageUrls({
    id: `local-${Date.now()}`,
    user_id: input.user_id,
    author_name: input.author_name,
    author_avatar: input.author_avatar,
    job_role: input.job_role ?? null,
    content: input.content,
    likes_count: 0,
    created_at: new Date().toISOString(),
    attachments: input.attachments.length > 0 ? input.attachments : undefined,
    marketplace_link: input.marketplace_link,
    marketplace_links: input.marketplace_links,
  });
}

export async function createHopePost(input: {
  user_id: string;
  author_name: string;
  author_avatar: string | null;
  job_role?: string | null;
  content: string;
  attachments?: HopePostAttachment[];
  marketplace_link?: string | null;
  marketplace_links?: string[];
}): Promise<HopePost> {
  const attachments = input.attachments ?? [];
  const { marketplace_link, marketplace_links } = resolveMarketplaceFields(input);

  const optimistic = withDerivedImageUrls(
    buildLocalHopePost({
      user_id: input.user_id,
      author_name: input.author_name,
      author_avatar: input.author_avatar,
      job_role: input.job_role ?? null,
      content: input.content,
      attachments,
      marketplace_link,
      marketplace_links,
    }),
  );
  stagePendingHopePost(optimistic);

  const supabase = getSupabase();

  if (supabase && isUuid(input.user_id)) {
    const baseRow = {
      user_id: input.user_id,
      author_name: input.author_name,
      author_avatar: input.author_avatar,
      job_role: input.job_role ?? null,
      content: input.content,
      likes_count: 0,
    };

    const fullInsert = await supabase
      .from("hope_posts")
      .insert({
        ...baseRow,
        attachments,
        marketplace_link,
        marketplace_links,
      })
      .select("*")
      .single();

    if (!fullInsert.error && fullInsert.data) {
      const saved = buildSavedHopePost(
        fullInsert.data,
        attachments,
        marketplace_link,
        marketplace_links,
      );
      clearPendingHopePost(optimistic.id);
      persistLocalPost(saved);
      return saved;
    }

    if (isSchemaMismatchError(fullInsert.error)) {
      const minimalInsert = await supabase.from("hope_posts").insert(baseRow).select("*").single();

      if (!minimalInsert.error && minimalInsert.data) {
        const postId = String(minimalInsert.data.id);
        await tryPersistAttachmentsToSupabase(supabase, postId, {
          attachments,
          marketplace_link,
          marketplace_links,
        });

        const saved = buildSavedHopePost(
          minimalInsert.data,
          attachments,
          marketplace_link,
          marketplace_links,
        );
        clearPendingHopePost(optimistic.id);
        persistLocalPost(saved);
        return saved;
      }
    }
  }

  clearPendingHopePost(optimistic.id);
  persistLocalPost(optimistic);
  return optimistic;
}

export async function updateHopePost(
  postId: string,
  userId: string,
  input: {
    content: string;
    attachments?: HopePostAttachment[];
    marketplace_link?: string | null;
    marketplace_links?: string[];
  },
): Promise<HopePost> {
  const attachments = input.attachments ?? [];
  const { marketplace_link, marketplace_links } = resolveMarketplaceFields(input);
  const edited_at = new Date().toISOString();

  const existing =
    readLocalPosts().find((entry) => entry.id === postId) ??
    ({
      id: postId,
      user_id: userId,
      author_name: "",
      author_avatar: null,
      job_role: null,
      content: input.content,
      likes_count: 0,
      created_at: edited_at,
    } satisfies HopePost);

  if (existing.user_id !== userId) {
    throw new Error("You can only edit your own posts.");
  }

  const supabase = getSupabase();

  if (supabase && isUuid(userId) && isUuid(postId)) {
    const fullUpdate = await supabase
      .from("hope_posts")
      .update({
        content: input.content,
        attachments,
        marketplace_link,
        marketplace_links,
        edited_at,
      })
      .eq("id", postId)
      .eq("user_id", userId)
      .select("*")
      .single();

    if (!fullUpdate.error && fullUpdate.data) {
      const saved = buildSavedHopePost(
        fullUpdate.data,
        attachments,
        marketplace_link,
        marketplace_links,
        edited_at,
      );
      replaceLocalPost(saved);
      return saved;
    }

    if (isSchemaMismatchError(fullUpdate.error)) {
      const minimalUpdate = await supabase
        .from("hope_posts")
        .update({ content: input.content, edited_at })
        .eq("id", postId)
        .eq("user_id", userId)
        .select("*")
        .single();

      if (!minimalUpdate.error && minimalUpdate.data) {
        await tryPersistAttachmentsToSupabase(supabase, postId, {
          attachments,
          marketplace_link,
          marketplace_links,
        });

        const saved = buildSavedHopePost(
          minimalUpdate.data,
          attachments,
          marketplace_link,
          marketplace_links,
          edited_at,
        );
        replaceLocalPost(saved);
        return saved;
      }
    }
  }

  const updated = withDerivedImageUrls({
    ...existing,
    content: input.content,
    attachments: attachments.length > 0 ? attachments : undefined,
    marketplace_link,
    marketplace_links,
    edited_at,
  });

  replaceLocalPost(updated);
  return updated;
}

export async function deleteHopePost(postId: string, userId: string): Promise<void> {
  const existing = readLocalPosts().find((entry) => entry.id === postId);
  if (existing && existing.user_id !== userId) {
    throw new Error("You can only delete your own posts.");
  }

  const supabase = getSupabase();
  if (supabase && isUuid(userId) && isUuid(postId)) {
    await supabase.from("hope_posts").delete().eq("id", postId).eq("user_id", userId);
  }

  deleteLocalPost(postId);
  clearPendingHopePost(postId);
}

export function getStorageMode(): "supabase" | "local" {
  return isSupabaseConfigured ? "supabase" : "local";
}
