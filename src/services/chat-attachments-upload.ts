import { classifyAttachmentKind } from "@/lib/chat-message-payload";
import {
  parseStorageUploadError,
  StorageBucketSetupError,
} from "@/lib/supabase-storage-bucket";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import type { ChatMessageAttachment } from "@/types/chat";

const DEFAULT_CHAT_BUCKET = "chat-attachments";
const UPLOAD_TIMEOUT_MS = 120_000;

let cachedChatBucket: string | null = null;

function readBucketEnv(name: string, viteName: string): string {
  const meta = import.meta.env as Record<string, string | undefined>;
  return meta[name]?.trim() || meta[viteName]?.trim() || "";
}

export function getChatAttachmentsBucketName(): string {
  return (
    readBucketEnv(
      "NEXT_PUBLIC_SUPABASE_CHAT_ATTACHMENTS_BUCKET",
      "VITE_SUPABASE_CHAT_ATTACHMENTS_BUCKET",
    ) || DEFAULT_CHAT_BUCKET
  );
}

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      setTimeout(
        () => reject(new Error(`${label} timed out after ${Math.round(ms / 1000)}s.`)),
        ms,
      );
    }),
  ]);
}

async function bucketExists(supabase: NonNullable<ReturnType<typeof getSupabase>>, bucketId: string) {
  const { data } = await supabase.storage.getBucket(bucketId);
  if (data) return true;
  const { data: buckets } = await supabase.storage.listBuckets();
  return Boolean(buckets?.some((bucket) => bucket.id === bucketId || bucket.name === bucketId));
}

async function ensureChatAttachmentsBucket(
  supabase: NonNullable<ReturnType<typeof getSupabase>>,
): Promise<string> {
  const bucketId = getChatAttachmentsBucketName();
  if (cachedChatBucket) return cachedChatBucket;

  if (await bucketExists(supabase, bucketId)) {
    cachedChatBucket = bucketId;
    return bucketId;
  }

  const { error } = await supabase.storage.createBucket(bucketId, {
    public: true,
    fileSizeLimit: 104_857_600,
  });

  if (!error || (await bucketExists(supabase, bucketId))) {
    cachedChatBucket = bucketId;
    return bucketId;
  }

  throw new StorageBucketSetupError(
    bucketId,
    `Create a public Storage bucket named "${bucketId}" in Supabase (Storage → New bucket) with upload policies for authenticated users.`,
  );
}

/** Upload a chat attachment to Supabase Storage and return a public HTTPS URL. */
export async function uploadChatFileToStorage(
  file: File,
  userId: string,
): Promise<ChatMessageAttachment> {
  if (!isSupabaseConfigured) {
    throw new Error(
      "Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local.",
    );
  }

  const supabase = getSupabase();
  if (!supabase) {
    throw new Error("Supabase client is unavailable.");
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) {
    throw new Error("Sign in to upload chat attachments to cloud storage.");
  }

  const bucketName = await ensureChatAttachmentsBucket(supabase);
  const safeName = sanitizeFileName(file.name);
  const path = `chats/${userId}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${safeName}`;

  const uploadPromise = supabase.storage.from(bucketName).upload(path, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type || undefined,
  });

  const { data, error } = await withTimeout(uploadPromise, UPLOAD_TIMEOUT_MS, "Chat upload");

  if (error) {
    const parsed = parseStorageUploadError(error);
    if (parsed.isBucketError) {
      cachedChatBucket = null;
      throw new StorageBucketSetupError(bucketName, parsed.message);
    }
    throw new Error(parsed.message);
  }

  const { data: publicUrl } = supabase.storage.from(bucketName).getPublicUrl(data.path);

  return {
    url: publicUrl.publicUrl,
    name: file.name,
    size: file.size,
    mimeType: file.type || "application/octet-stream",
    kind: classifyAttachmentKind(file.type, file.name),
  };
}
