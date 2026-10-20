import type { HopeComment } from "@/types/hope-post";

const STORAGE_KEY = "pivoton:hope-sponsor-ad-comments";

export function sponsorAdThreadPostId(postId: string, campaignId: string): string {
  return `sponsor-ad:${postId}:${campaignId}`;
}

function readAll(): HopeComment[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as HopeComment[]) : [];
  } catch {
    return [];
  }
}

function writeAll(comments: HopeComment[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(comments));
}

export function readSponsorAdComments(postId: string, campaignId: string): HopeComment[] {
  const threadId = sponsorAdThreadPostId(postId, campaignId);
  return readAll()
    .filter((c) => c.post_id === threadId)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
}

export async function createSponsorAdComment(input: {
  postId: string;
  campaignId: string;
  parent_id: string | null;
  user_id: string;
  author_name: string;
  author_avatar: string | null;
  job_role?: string | null;
  content: string;
}): Promise<HopeComment> {
  const comment: HopeComment = {
    id: `local-ad-c-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    post_id: sponsorAdThreadPostId(input.postId, input.campaignId),
    parent_id: input.parent_id,
    user_id: input.user_id,
    author_name: input.author_name,
    author_avatar: input.author_avatar,
    job_role: input.job_role ?? null,
    content: input.content,
    created_at: new Date().toISOString(),
  };

  const all = readAll();
  all.push(comment);
  writeAll(all);
  return comment;
}
