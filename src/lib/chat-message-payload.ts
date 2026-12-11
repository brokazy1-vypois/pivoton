import { isLocalChatBlobUrl } from "@/lib/chat-attachment-blob-store";
import type { ChatAttachmentKind, ChatMessageAttachment } from "@/types/chat";

export interface ChatMessagePayload {
  text: string;
  attachments: ChatMessageAttachment[];
  aiPersona?: boolean;
}

export function serializeChatMessageContent(payload: ChatMessagePayload): string {
  const text = payload.text.trim();
  const useJson = payload.attachments.length > 0 || Boolean(payload.aiPersona);
  if (!useJson) return text;
  return JSON.stringify({
    v: 1,
    text,
    attachments: payload.attachments,
    ...(payload.aiPersona ? { aiPersona: true } : {}),
  });
}

export function parseChatMessageContent(content: string): ChatMessagePayload {
  const trimmed = content.trim();
  if (!trimmed.startsWith("{")) {
    return { text: content, attachments: [] };
  }
  try {
    const parsed = JSON.parse(trimmed) as {
      v?: number;
      text?: string;
      attachments?: ChatMessageAttachment[];
      aiPersona?: boolean;
    };
    if (parsed.v !== 1) return { text: content, attachments: [] };
    return {
      text: String(parsed.text ?? ""),
      attachments: Array.isArray(parsed.attachments)
        ? parsed.attachments.map((item) => normalizeAttachmentRecord(item))
        : [],
      aiPersona: Boolean(parsed.aiPersona),
    };
  } catch {
    return { text: content, attachments: [] };
  }
}

const IMAGE_FILE_EXT = /\.(jpe?g|png|gif|webp|bmp|svg|heic|avif)$/i;
const VIDEO_FILE_EXT = /\.(mp4|mov|webm|m4v|ogv|ogg|mkv)$/i;

export function classifyAttachmentKind(mimeType: string, fileName: string): ChatAttachmentKind {
  const mime = (mimeType || "").trim().toLowerCase();
  const lower = (fileName || "").trim().toLowerCase();
  if (mime === "image/gif" || lower.endsWith(".gif")) return "gif";
  if (mime.startsWith("image/") || IMAGE_FILE_EXT.test(lower)) return "image";
  if (mime.startsWith("video/") || VIDEO_FILE_EXT.test(lower)) return "video";
  return "document";
}

export function resolveAttachmentKind(
  attachment: Pick<ChatMessageAttachment, "kind" | "mimeType" | "name">,
): ChatAttachmentKind {
  const inferred = classifyAttachmentKind(attachment.mimeType, attachment.name);
  if (inferred !== "document") return inferred;
  if (
    attachment.kind === "image" ||
    attachment.kind === "gif" ||
    attachment.kind === "video"
  ) {
    return attachment.kind;
  }
  return "document";
}

export function isVisualAttachmentKind(kind: ChatAttachmentKind): boolean {
  return kind === "image" || kind === "gif" || kind === "video";
}

/** URLs that can be shown inline in `<img>` / `<video>` (includes blob/data for optimistic UI). */
export function isRenderableAttachmentUrl(url: string): boolean {
  if (!url) return false;
  if (isStrippedAttachmentUrl(url)) return false;
  if (isLocalChatBlobUrl(url)) return true;
  if (url.startsWith("blob:") || url.startsWith("data:")) return true;
  return /^https?:\/\//i.test(url);
}

function normalizeAttachmentRecord(raw: ChatMessageAttachment): ChatMessageAttachment {
  const name = String(raw.name ?? "attachment");
  const mimeType = String(raw.mimeType ?? "application/octet-stream");
  const kind = resolveAttachmentKind({
    kind: raw.kind,
    mimeType,
    name,
  });
  return {
    url: String(raw.url ?? ""),
    name,
    size: Number(raw.size) || 0,
    mimeType,
    kind,
  };
}

export function formatAttachmentSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const STRIPPED_ATTACHMENT_PREFIX = "local-stripped://";

export function isPersistableAttachmentUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith("data:") || url.startsWith("blob:")) return false;
  if (url.startsWith(STRIPPED_ATTACHMENT_PREFIX)) return false;
  if (isLocalChatBlobUrl(url)) return true;
  return url.length <= 2048;
}

/** Remove heavy inline file payloads before writing chat history to localStorage. */
export function slimChatMessageContentForStorage(content: string): string {
  const trimmed = content.trim();
  if (!trimmed.startsWith("{")) {
    return trimmed.length > 4000 ? `${trimmed.slice(0, 4000)}…` : content;
  }

  const payload = parseChatMessageContent(content);
  const attachments = payload.attachments.map((attachment) => {
    if (isPersistableAttachmentUrl(attachment.url)) return attachment;
    return {
      ...attachment,
      url: `${STRIPPED_ATTACHMENT_PREFIX}${encodeURIComponent(attachment.name)}`,
    };
  });

  return serializeChatMessageContent({
    text: payload.text,
    attachments,
    aiPersona: payload.aiPersona,
  });
}

export function isStrippedAttachmentUrl(url: string): boolean {
  return url.startsWith(STRIPPED_ATTACHMENT_PREFIX);
}
