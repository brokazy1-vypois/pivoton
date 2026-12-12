export interface ChatParticipant {
  user_id: string;
  display_name: string;
  display_avatar: string;
  last_read_at: string | null;
}

<<<<<<< HEAD
export type ChatConversationKind = "direct" | "group";

export type ChatAttachmentKind = "image" | "video" | "gif" | "document";

export interface ChatMessageAttachment {
  url: string;
  name: string;
  size: number;
  mimeType: string;
  kind: ChatAttachmentKind;
}

export type PendingChatAttachmentStatus = "compressing" | "uploading" | "ready" | "error";

export interface PendingChatAttachment {
  key: string;
  file: File;
  status: PendingChatAttachmentStatus;
  statusLabel?: string;
  attachment?: ChatMessageAttachment;
  errorMessage?: string;
}

export interface ChatConversation {
  id: string;
  direct_key: string | null;
  kind?: ChatConversationKind;
  title?: string | null;
=======
export interface ChatConversation {
  id: string;
  direct_key: string | null;
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
  created_at: string;
  updated_at: string;
  participants?: ChatParticipant[];
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_name: string;
  content: string;
  created_at: string;
}

export interface ChatPeer {
  userId: string;
  fullName: string;
  avatar: string;
}

export type PeerCallMode = "audio" | "video";
