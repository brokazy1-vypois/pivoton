<<<<<<< HEAD
import {
  classifyAttachmentKind,
  serializeChatMessageContent,
  slimChatMessageContentForStorage,
  type ChatMessagePayload,
} from "@/lib/chat-message-payload";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { saveChatAttachmentBlob } from "@/lib/chat-attachment-blob-store";
import { CHAT_VIDEO_OFFLINE_TARGET_BYTES, prepareChatMediaFileForUpload } from "@/lib/chat-media-compress";
import { uploadChatFileToStorage } from "@/services/chat-attachments-upload";
import { fileToDataUrl } from "@/services/hope-post-attachments";
import type {
  ChatConversation,
  ChatMessage,
  ChatMessageAttachment,
  ChatPeer,
} from "@/types/chat";

const LOCAL_CONVERSATIONS_KEY = "pivoton-chat-conversations";
const LOCAL_MESSAGES_KEY = "pivoton-chat-messages";
const MAX_CACHED_CHAT_MESSAGES = 100;
const MIN_CACHED_CHAT_MESSAGES = 25;
=======
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import type { ChatConversation, ChatMessage, ChatPeer } from "@/types/chat";

const LOCAL_CONVERSATIONS_KEY = "pivoton-chat-conversations";
const LOCAL_MESSAGES_KEY = "pivoton-chat-messages";
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2

function directKey(userA: string, userB: string): string {
  return [userA, userB].sort().join("::");
}

function readLocalConversations(): ChatConversation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_CONVERSATIONS_KEY);
    return raw ? (JSON.parse(raw) as ChatConversation[]) : [];
  } catch {
    return [];
  }
}

<<<<<<< HEAD
function isStorageQuotaError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const name = (error as { name?: string }).name ?? "";
  const message = String((error as { message?: string }).message ?? error);
  return name === "QuotaExceededError" || message.toLowerCase().includes("quota");
}

function writeLocalConversations(conversations: ChatConversation[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_CONVERSATIONS_KEY, JSON.stringify(conversations));
  } catch (error) {
    if (!isStorageQuotaError(error)) {
      console.warn("Failed to cache chat conversations.", error);
    }
  }
=======
function writeLocalConversations(conversations: ChatConversation[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOCAL_CONVERSATIONS_KEY, JSON.stringify(conversations));
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
}

function readLocalMessages(): ChatMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_MESSAGES_KEY);
    return raw ? (JSON.parse(raw) as ChatMessage[]) : [];
  } catch {
    return [];
  }
}

<<<<<<< HEAD
function slimMessageForLocalCache(message: ChatMessage): ChatMessage {
  return {
    ...message,
    content: slimChatMessageContentForStorage(message.content),
  };
}

function writeLocalMessages(messages: ChatMessage[]) {
  if (typeof window === "undefined") return;

  const sorted = [...messages].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  );

  let keepCount = MAX_CACHED_CHAT_MESSAGES;
  let batch = sorted.slice(-keepCount).map(slimMessageForLocalCache);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      localStorage.setItem(LOCAL_MESSAGES_KEY, JSON.stringify(batch));
      return;
    } catch (error) {
      if (!isStorageQuotaError(error)) {
        console.warn("Failed to cache chat messages.", error);
        return;
      }

      keepCount = Math.max(MIN_CACHED_CHAT_MESSAGES, Math.floor(keepCount * 0.5));
      batch = sorted.slice(-keepCount).map(slimMessageForLocalCache);

      if (keepCount <= MIN_CACHED_CHAT_MESSAGES && attempt >= 3) {
        try {
          localStorage.removeItem(LOCAL_MESSAGES_KEY);
          localStorage.setItem(LOCAL_MESSAGES_KEY, JSON.stringify(batch.slice(-MIN_CACHED_CHAT_MESSAGES)));
        } catch {
          console.warn(
            "LocalStorage quota exceeded for pivoton-chat-messages. Skipping local cache.",
          );
        }
        return;
      }
    }
  }
=======
function writeLocalMessages(messages: ChatMessage[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOCAL_MESSAGES_KEY, JSON.stringify(messages));
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
}

function mapConversationRow(row: Record<string, unknown>): ChatConversation {
  return {
    id: String(row.id),
    direct_key: row.direct_key ? String(row.direct_key) : null,
<<<<<<< HEAD
    kind: row.kind === "group" ? "group" : "direct",
    title: row.title ? String(row.title) : null,
=======
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
    created_at: String(row.created_at),
    updated_at: String(row.updated_at ?? row.created_at),
  };
}

<<<<<<< HEAD
export function getConversationDisplayTitle(
  conversation: ChatConversation,
  currentUserId: string,
): string {
  if (conversation.kind === "group") {
    return conversation.title?.trim() || "Group chat";
  }
  const peer = conversation.participants?.find((p) => p.user_id !== currentUserId);
  return peer?.display_name ?? "Direct message";
}

export function getConversationLastMessage(conversationId: string): ChatMessage | null {
  const messages = readLocalMessages()
    .filter((m) => m.conversation_id === conversationId)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  return messages.at(-1) ?? null;
}

export async function fetchUserConversations(userId: string): Promise<ChatConversation[]> {
  const local = readLocalConversations()
    .filter((conversation) =>
      conversation.participants?.some((participant) => participant.user_id === userId),
    )
    .sort(
      (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
    );

  return local.map((conversation) => ({
    ...conversation,
    kind: conversation.kind ?? (conversation.direct_key ? "direct" : "group"),
  }));
}

export async function createGroupConversation(
  currentUser: ChatPeer,
  members: ChatPeer[],
  title: string,
): Promise<ChatConversation> {
  const uniqueMembers = members.filter(
    (member, index, all) =>
      member.userId !== currentUser.userId &&
      all.findIndex((item) => item.userId === member.userId) === index,
  );

  if (uniqueMembers.length === 0) {
    throw new Error("Add at least one member to create a group chat.");
  }

  const now = new Date().toISOString();
  const participants = [
    {
      user_id: currentUser.userId,
      display_name: currentUser.fullName,
      display_avatar: currentUser.avatar,
      last_read_at: now,
    },
    ...uniqueMembers.map((member) => ({
      user_id: member.userId,
      display_name: member.fullName,
      display_avatar: member.avatar,
      last_read_at: null as string | null,
    })),
  ];

  const conversation: ChatConversation = {
    id: createLocalId(),
    direct_key: null,
    kind: "group",
    title: title.trim() || "Group chat",
    created_at: now,
    updated_at: now,
    participants,
  };

  writeLocalConversations([conversation, ...readLocalConversations()]);
  return conversation;
}

const MAX_CHAT_INLINE_DATA_URL_BYTES = 256 * 1024;

export async function uploadChatAttachment(
  userId: string,
  file: File,
  options?: { skipPrepare?: boolean },
): Promise<ChatMessageAttachment> {
  const uploadFile = options?.skipPrepare
    ? file
    : (await prepareChatMediaFileForUpload(file)).file;

  try {
    return await uploadChatFileToStorage(uploadFile, userId);
  } catch (storageError) {
    if (!isSupabaseConfigured) {
      if (uploadFile.size <= MAX_CHAT_INLINE_DATA_URL_BYTES) {
        const url = await fileToDataUrl(uploadFile);
        return {
          url,
          name: uploadFile.name,
          size: uploadFile.size,
          mimeType: uploadFile.type || "application/octet-stream",
          kind: classifyAttachmentKind(uploadFile.type, uploadFile.name),
        };
      }

      if (uploadFile.size <= CHAT_VIDEO_OFFLINE_TARGET_BYTES) {
        const url = await saveChatAttachmentBlob(uploadFile);
        return {
          url,
          name: uploadFile.name,
          size: uploadFile.size,
          mimeType: uploadFile.type || "application/octet-stream",
          kind: classifyAttachmentKind(uploadFile.type, uploadFile.name),
        };
      }

      throw new Error(
        "This file is still too large after optimization. Try a shorter video or enable Supabase storage.",
      );
    }

    throw storageError instanceof Error
      ? storageError
      : new Error("Could not upload attachment to Supabase Storage.");
  }
}

=======
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
function mapMessageRow(row: Record<string, unknown>): ChatMessage {
  return {
    id: String(row.id),
    conversation_id: String(row.conversation_id),
    sender_id: String(row.sender_id),
    sender_name: String(row.sender_name ?? ""),
    content: String(row.content),
    created_at: String(row.created_at),
  };
}

function createLocalId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function createLocalConversation(
  currentUser: ChatPeer,
  targetUser: ChatPeer,
): ChatConversation {
  const key = directKey(currentUser.userId, targetUser.userId);
  const existing = readLocalConversations().find((c) => c.direct_key === key);
  if (existing) return existing;

  const now = new Date().toISOString();
  const conversation: ChatConversation = {
    id: createLocalId(),
    direct_key: key,
<<<<<<< HEAD
    kind: "direct",
    title: null,
=======
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
    created_at: now,
    updated_at: now,
    participants: [
      {
        user_id: currentUser.userId,
        display_name: currentUser.fullName,
        display_avatar: currentUser.avatar,
        last_read_at: now,
      },
      {
        user_id: targetUser.userId,
        display_name: targetUser.fullName,
        display_avatar: targetUser.avatar,
        last_read_at: null,
      },
    ],
  };

  const conversations = [...readLocalConversations(), conversation];
  writeLocalConversations(conversations);
  return conversation;
}

async function createSupabaseConversation(
  currentUser: ChatPeer,
  targetUser: ChatPeer,
): Promise<ChatConversation | null> {
  const supabase = getSupabase();
  if (!supabase) return null;

  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return null;

    const key = directKey(currentUser.userId, targetUser.userId);

    const { data: existing, error: existingError } = await supabase
      .from("conversations")
      .select("id, direct_key, created_at, updated_at")
      .eq("direct_key", key)
      .maybeSingle();

    if (existingError) {
      // Table missing or RLS blocked — use local fallback.
      return null;
    }

    if (existing) return mapConversationRow(existing);

    const { data: created, error: createError } = await supabase
      .from("conversations")
      .insert({ direct_key: key })
      .select("id, direct_key, created_at, updated_at")
      .single();

    if (createError || !created) return null;

    const conversation = mapConversationRow(created);

    const { error: participantsError } = await supabase.from("conversation_participants").upsert(
      [
        {
          conversation_id: conversation.id,
          user_id: currentUser.userId,
          display_name: currentUser.fullName,
          display_avatar: currentUser.avatar,
        },
        {
          conversation_id: conversation.id,
          user_id: targetUser.userId,
          display_name: targetUser.fullName,
          display_avatar: targetUser.avatar,
        },
      ],
      { onConflict: "conversation_id,user_id" },
    );

    if (participantsError) return null;

    return conversation;
  } catch {
    return null;
  }
}

export async function getOrCreateDirectConversation(
  currentUser: ChatPeer,
  targetUser: ChatPeer,
): Promise<ChatConversation> {
  if (currentUser.userId === targetUser.userId) {
    throw new Error("Cannot start a conversation with yourself.");
  }

  try {
    if (isSupabaseConfigured) {
      const remote = await createSupabaseConversation(currentUser, targetUser);
      if (remote) return remote;
    }
  } catch {
    // Use local fallback below.
  }

  return createLocalConversation(currentUser, targetUser);
}

export async function fetchConversationMessages(conversationId: string): Promise<ChatMessage[]> {
  const supabase = getSupabase();

  if (supabase) {
    const { data, error } = await supabase
      .from("messages")
      .select("id, conversation_id, sender_id, sender_name, content, created_at")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });

    if (!error && data) {
      const remote = data.map(mapMessageRow);
      const local = readLocalMessages().filter((m) => m.conversation_id === conversationId);
      const map = new Map<string, ChatMessage>();
      for (const message of remote) map.set(message.id, message);
      for (const message of local) map.set(message.id, message);
      return Array.from(map.values()).sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
      );
    }
  }

  return readLocalMessages()
    .filter((m) => m.conversation_id === conversationId)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
}

export async function sendChatMessage(input: {
  conversationId: string;
  sender: ChatPeer;
  content: string;
<<<<<<< HEAD
  payload?: ChatMessagePayload;
}): Promise<ChatMessage> {
  const payload: ChatMessagePayload = input.payload ?? {
    text: input.content,
    attachments: [],
  };
  const serialized = serializeChatMessageContent(payload);
  if (!serialized.trim()) throw new Error("Message cannot be empty.");
=======
}): Promise<ChatMessage> {
  const trimmed = input.content.trim();
  if (!trimmed) throw new Error("Message cannot be empty.");
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2

  const supabase = getSupabase();
  const now = new Date().toISOString();

  if (supabase) {
    const { data, error } = await supabase
      .from("messages")
      .insert({
        conversation_id: input.conversationId,
        sender_id: input.sender.userId,
        sender_name: input.sender.fullName,
<<<<<<< HEAD
        content: serialized,
=======
        content: trimmed,
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
      })
      .select("id, conversation_id, sender_id, sender_name, content, created_at")
      .single();

    if (!error && data) {
      await supabase
        .from("conversations")
        .update({ updated_at: now })
        .eq("id", input.conversationId);

      return mapMessageRow(data);
    }
  }

  const message: ChatMessage = {
    id: createLocalId(),
    conversation_id: input.conversationId,
    sender_id: input.sender.userId,
    sender_name: input.sender.fullName,
<<<<<<< HEAD
    content: serialized,
    created_at: now,
  };

  try {
    writeLocalMessages([...readLocalMessages(), message]);
  } catch {
    // writeLocalMessages is non-throwing; guard legacy callers.
  }
=======
    content: trimmed,
    created_at: now,
  };

  writeLocalMessages([...readLocalMessages(), message]);
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2

  const conversations = readLocalConversations().map((c) =>
    c.id === input.conversationId ? { ...c, updated_at: now } : c,
  );
  writeLocalConversations(conversations);

  return message;
}

export async function markConversationRead(conversationId: string, userId: string): Promise<void> {
  const now = new Date().toISOString();
  const supabase = getSupabase();

  if (supabase) {
    await supabase
      .from("conversation_participants")
      .update({ last_read_at: now })
      .eq("conversation_id", conversationId)
      .eq("user_id", userId);
  }

  const conversations = readLocalConversations().map((c) => {
    if (c.id !== conversationId) return c;
    return {
      ...c,
      participants: c.participants?.map((p) =>
        p.user_id === userId ? { ...p, last_read_at: now } : p,
      ),
    };
  });
  writeLocalConversations(conversations);
}

<<<<<<< HEAD
/** Conversations the user participates in (for global assistant alerts). */
export function readLocalConversationsForAlerts(userId: string): ChatConversation[] {
  return readLocalConversations().filter((conversation) =>
    conversation.participants?.some((participant) => participant.user_id === userId),
  );
}

=======
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
export function countUnreadMessages(conversationId: string, userId: string): number {
  const conversation = readLocalConversations().find((c) => c.id === conversationId);
  const lastRead =
    conversation?.participants?.find((p) => p.user_id === userId)?.last_read_at ?? null;

  return readLocalMessages().filter((m) => {
    if (m.conversation_id !== conversationId) return false;
    if (m.sender_id === userId) return false;
    if (!lastRead) return true;
    return new Date(m.created_at).getTime() > new Date(lastRead).getTime();
  }).length;
}

export function subscribeToConversationMessages(
  conversationId: string,
  onMessage: (message: ChatMessage) => void,
): () => void {
  const supabase = getSupabase();
  if (!supabase) return () => {};

  try {
    const channel = supabase
      .channel(`messages:${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          onMessage(mapMessageRow(payload.new as Record<string, unknown>));
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  } catch {
    return () => {};
  }
}

export function subscribeToTypingIndicator(
  conversationId: string,
  onTyping: (payload: { userId: string; name: string; isTyping: boolean }) => void,
): {
  unsubscribe: () => void;
  broadcastTyping: (userId: string, name: string, isTyping: boolean) => void;
} {
  const supabase = getSupabase();
  if (!supabase) {
    return {
      unsubscribe: () => {},
      broadcastTyping: () => {},
    };
  }

  try {
    const channel = supabase
      .channel(`typing:${conversationId}`, {
        config: { broadcast: { self: false } },
      })
      .on("broadcast", { event: "typing" }, (payload) => {
        const data = payload.payload as { userId?: string; name?: string; isTyping?: boolean };
        if (!data?.userId || !data?.name) return;
        onTyping({ userId: data.userId, name: data.name, isTyping: Boolean(data.isTyping) });
      })
      .subscribe();

    return {
      unsubscribe: () => {
        void supabase.removeChannel(channel);
      },
      broadcastTyping: (userId, name, isTyping) => {
        void channel.send({
          type: "broadcast",
          event: "typing",
          payload: { userId, name, isTyping },
        });
      },
    };
  } catch {
    return {
      unsubscribe: () => {},
      broadcastTyping: () => {},
    };
  }
}
