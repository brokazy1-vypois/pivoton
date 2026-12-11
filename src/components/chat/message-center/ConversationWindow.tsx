import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Loader2, Paperclip, Send, Smile, Sticker } from "lucide-react";
import { toast } from "sonner";
import {
  ChatAttachmentPreviewBar,
  filePreviewKey,
} from "@/components/chat/message-center/ChatAttachmentPreviewBar";
import { ConversationHeader } from "@/components/chat/message-center/ConversationHeader";
import { MediaAttachmentPreview } from "@/components/chat/message-center/MediaAttachmentPreview";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  compressStatusLabelForFile,
  prepareChatMediaFileForUpload,
} from "@/lib/chat-media-compress";
import { mergePersonaPromptsForLlm } from "@/lib/chat-ai-persona-settings";
import { parseChatMessageContent } from "@/lib/chat-message-payload";
import { cn } from "@/lib/utils";
import {
  fetchConversationMessages,
  getConversationDisplayTitle,
  markConversationRead,
  sendChatMessage,
  subscribeToConversationMessages,
  subscribeToTypingIndicator,
  uploadChatAttachment,
} from "@/services/chat";
import type {
  ChatConversation,
  ChatMessage,
  ChatMessageAttachment,
  ChatPeer,
  PendingChatAttachment,
} from "@/types/chat";

const QUICK_EMOJIS = ["😀", "😂", "😍", "🙏", "🔥", "✨", "💚", "🎉", "👍", "🚀", "💡", "🛒"];
const STICKERS = ["🤖", "💎", "🌟", "🎯", "💬", "📈", "🛍️", "🧠", "⚡", "🏆", "🫶", "🤑"];
const DRAFT_TEXTAREA_MIN_HEIGHT_PX = 40;
const DRAFT_TEXTAREA_MAX_HEIGHT_PX = 72;

function adjustDraftTextareaHeight(textarea: HTMLTextAreaElement | null) {
  if (!textarea) return;
  textarea.style.height = "auto";
  const nextHeight = Math.min(textarea.scrollHeight, DRAFT_TEXTAREA_MAX_HEIGHT_PX);
  textarea.style.height = `${Math.max(nextHeight, DRAFT_TEXTAREA_MIN_HEIGHT_PX)}px`;
  textarea.style.overflowY =
    textarea.scrollHeight > DRAFT_TEXTAREA_MAX_HEIGHT_PX ? "auto" : "hidden";
}

function resetDraftTextareaHeight(textarea: HTMLTextAreaElement | null) {
  if (!textarea) return;
  textarea.style.height = `${DRAFT_TEXTAREA_MIN_HEIGHT_PX}px`;
  textarea.style.overflowY = "hidden";
}

function formatMessageTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

interface ConversationWindowProps {
  conversation: ChatConversation | null;
  currentUser: ChatPeer;
  userPersonaContext?: string;
  chatAiEnabled: boolean;
  onChatAiEnabledChange: (enabled: boolean) => void;
  globalPersonaPrompt: string;
  localPersonaPrompt: string;
  onLocalPersonaPromptSave: (prompt: string) => void;
  onActivity?: () => void;
}

export function ConversationWindow({
  conversation,
  currentUser,
  userPersonaContext,
  chatAiEnabled,
  onChatAiEnabledChange,
  globalPersonaPrompt,
  localPersonaPrompt,
  onLocalPersonaPromptSave,
  onActivity,
}: ConversationWindowProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [pendingAttachments, setPendingAttachments] = useState<PendingChatAttachment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [typingName, setTypingName] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const draftTextareaRef = useRef<HTMLTextAreaElement>(null);
  const typingTimeoutRef = useRef<number | null>(null);
  const typingBroadcastRef = useRef<((isTyping: boolean) => void) | null>(null);
  const chatAiEnabledRef = useRef(chatAiEnabled);
  const personaInstructionsRef = useRef("");
  const handledPersonaIncomingRef = useRef<Set<string>>(new Set());

  const conversationId = conversation?.id ?? null;

  useEffect(() => {
    chatAiEnabledRef.current = chatAiEnabled;
  }, [chatAiEnabled]);

  useEffect(() => {
    personaInstructionsRef.current = mergePersonaPromptsForLlm(
      globalPersonaPrompt,
      localPersonaPrompt,
    );
  }, [globalPersonaPrompt, localPersonaPrompt]);

  useEffect(() => {
    handledPersonaIncomingRef.current.clear();
  }, [conversationId]);

  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    void fetchConversationMessages(conversationId).then((history) => {
      if (!cancelled) {
        setMessages(history);
        setIsLoading(false);
        void markConversationRead(conversationId, currentUser.userId);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [conversationId, currentUser.userId]);

  useEffect(() => {
    if (!conversationId) return;

    const typing = subscribeToTypingIndicator(conversationId, (payload) => {
      if (payload.userId === currentUser.userId) return;
      setTypingName(payload.isTyping ? payload.name : null);
    });

    typingBroadcastRef.current = (isTyping: boolean) => {
      typing.broadcastTyping(currentUser.userId, currentUser.fullName, isTyping);
    };

    return () => {
      typingBroadcastRef.current = null;
      typing.unsubscribe();
    };
  }, [conversationId, currentUser.userId, currentUser.fullName]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, typingName]);

  useLayoutEffect(() => {
    adjustDraftTextareaHeight(draftTextareaRef.current);
  }, [draft]);

  const broadcastTyping = useCallback((isTyping: boolean) => {
    typingBroadcastRef.current?.(isTyping);
  }, []);

  const tryPersonaAutoReply = useCallback(
    async (incoming: ChatMessage, history: ChatMessage[]) => {
      if (!conversationId || !conversation) return;
      if (incoming.sender_id === currentUser.userId) return;

      if (!chatAiEnabledRef.current) return;
      if (handledPersonaIncomingRef.current.has(incoming.id)) return;
      handledPersonaIncomingRef.current.add(incoming.id);

      const delayMs = 1500 + Math.random() * 1500;
      await new Promise((resolve) => window.setTimeout(resolve, delayMs));

      if (!chatAiEnabledRef.current) return;

      broadcastTyping(true);
      try {
        const title = getConversationDisplayTitle(conversation, currentUser.userId);
        const { generateChatPersonaReply } = await import("@/services/chat-ai-persona");
        const personaInstructions = personaInstructionsRef.current;
        const reply = await generateChatPersonaReply({
          userDisplayName: currentUser.fullName,
          userContext: userPersonaContext,
          personaInstructions: personaInstructions || undefined,
          conversationTitle: title,
          incomingMessage: incoming,
          history,
          currentUserId: currentUser.userId,
        });

        const saved = await sendChatMessage({
          conversationId,
          sender: currentUser,
          content: reply,
          payload: { text: reply, attachments: [], aiPersona: true },
        });

        setMessages((current) => {
          if (current.some((message) => message.id === saved.id)) return current;
          return [...current, saved];
        });
        await markConversationRead(conversationId, currentUser.userId);
        onActivity?.();
      } catch (error) {
        toast.error("AI persona could not reply", {
          description: error instanceof Error ? error.message : undefined,
        });
      } finally {
        broadcastTyping(false);
      }
    },
    [broadcastTyping, conversation, conversationId, currentUser, onActivity, userPersonaContext],
  );

  const tryPersonaAutoReplyRef = useRef(tryPersonaAutoReply);
  useEffect(() => {
    tryPersonaAutoReplyRef.current = tryPersonaAutoReply;
  }, [tryPersonaAutoReply]);

  useEffect(() => {
    if (!conversationId) return;

    return subscribeToConversationMessages(conversationId, (message) => {
      setMessages((current) => {
        if (current.some((m) => m.id === message.id)) return current;
        const next = [...current, message];
        if (message.sender_id !== currentUser.userId) {
          void tryPersonaAutoReplyRef.current(message, next);
        }
        return next;
      });
      if (message.sender_id !== currentUser.userId) {
        void markConversationRead(conversationId, currentUser.userId);
      }
    });
  }, [conversationId, currentUser.userId]);

  const handleDraftChange = (value: string) => {
    setDraft(value);
    broadcastTyping(true);
    if (typingTimeoutRef.current !== null) window.clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = window.setTimeout(() => broadcastTyping(false), 1200);
  };

  const appendEmoji = (symbol: string) => {
    setDraft((current) => `${current}${symbol}`);
  };

  const enqueueAttachmentUploads = (files: File[]) => {
    const entries: PendingChatAttachment[] = files.map((file) => ({
      key: filePreviewKey(file),
      file,
      status: "compressing",
      statusLabel: compressStatusLabelForFile(file) ?? "Optimizing…",
    }));

    setPendingAttachments((current) => {
      const existing = new Set(current.map((item) => item.key));
      const merged = [...current];
      for (const entry of entries) {
        if (!existing.has(entry.key)) merged.push(entry);
      }
      return merged;
    });

    for (const entry of entries) {
      void (async () => {
        try {
          const prepared = await prepareChatMediaFileForUpload(entry.file);
          setPendingAttachments((current) =>
            current.map((item) =>
              item.key === entry.key
                ? {
                    ...item,
                    file: prepared.file,
                    status: "uploading",
                    statusLabel: prepared.optimized
                      ? prepared.statusLabel ?? "Uploading…"
                      : "Uploading…",
                  }
                : item,
            ),
          );

          const attachment = await uploadChatAttachment(currentUser.userId, prepared.file, {
            skipPrepare: true,
          });

          setPendingAttachments((current) =>
            current.map((item) =>
              item.key === entry.key
                ? { ...item, status: "ready", attachment, statusLabel: undefined }
                : item,
            ),
          );
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "Attachment upload failed.";
          setPendingAttachments((current) =>
            current.map((item) =>
              item.key === entry.key
                ? { ...item, status: "error", errorMessage: message, statusLabel: undefined }
                : item,
            ),
          );
          toast.error("Upload failed", { description: message });
        }
      })();
    }
  };

  const handleSend = async () => {
    if (!conversationId) return;
    const text = draft.trim();
    if (!text && pendingAttachments.length === 0) return;

    if (pendingAttachments.some((item) => item.status === "compressing")) {
      toast.message("Optimizing attachments", {
        description: "Wait for compression to finish before sending.",
      });
      return;
    }

    if (pendingAttachments.some((item) => item.status === "uploading")) {
      toast.message("Uploads in progress", {
        description: "Wait for uploads to finish before sending.",
      });
      return;
    }

    if (pendingAttachments.some((item) => item.status === "error")) {
      toast.error("Remove failed attachments before sending.");
      return;
    }

    setIsSending(true);
    try {
      const attachments: ChatMessageAttachment[] = pendingAttachments
        .filter((item) => item.status === "ready" && item.attachment)
        .map((item) => item.attachment as ChatMessageAttachment);

      const saved = await sendChatMessage({
        conversationId,
        sender: currentUser,
        content: text,
        payload: { text, attachments },
      });

      setMessages((current) => {
        if (current.some((m) => m.id === saved.id)) return current;
        return [...current, saved];
      });
      setDraft("");
      resetDraftTextareaHeight(draftTextareaRef.current);
      setPendingAttachments([]);
      broadcastTyping(false);
      await markConversationRead(conversationId, currentUser.userId);
      onActivity?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send message.");
    } finally {
      setIsSending(false);
    }
  };

  if (!conversation) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-slate-950/30 p-8 text-center">
        <p className="text-sm font-medium text-slate-200">Pivoton Message Center</p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Select a conversation or start a chat from a member profile.
        </p>
      </div>
    );
  }

  const title = getConversationDisplayTitle(conversation, currentUser.userId);
  const isGroup = conversation.kind === "group";

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-slate-950/20">
      <ConversationHeader
        conversation={conversation}
        title={title}
        chatAiEnabled={chatAiEnabled}
        onChatAiEnabledChange={onChatAiEnabledChange}
        localPersonaPrompt={localPersonaPrompt}
        onLocalPersonaPromptSave={onLocalPersonaPromptSave}
      />

      <div ref={listRef} className="custom-scrollbar flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {isLoading ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading messages…
          </div>
        ) : messages.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground">No messages yet. Say hello!</p>
        ) : (
          messages.map((message) => {
            const isMine = message.sender_id === currentUser.userId;
            const payload = parseChatMessageContent(message.content);
            return (
              <div
                key={message.id}
                className={cn("flex flex-col gap-1", isMine ? "items-end" : "items-start")}
              >
                {!isMine && isGroup ? (
                  <span className="text-[10px] font-medium text-muted-foreground">
                    {message.sender_name}
                  </span>
                ) : null}
                <div
                  className={cn(
                    "flex max-w-[min(100%,22rem)] flex-col gap-2",
                    isMine ? "items-end" : "items-start",
                  )}
                >
                  {payload.attachments.length > 0 ? (
                    <div
                      className={cn(
                        "flex w-full flex-col gap-2",
                        isMine ? "items-end" : "items-start",
                      )}
                    >
                      {payload.attachments.map((attachment, attachmentIndex) => (
                        <MediaAttachmentPreview
                          key={`${message.id}-${attachment.url}-${attachmentIndex}`}
                          attachment={attachment}
                        />
                      ))}
                    </div>
                  ) : null}
                  {payload.text ? (
                    <div
                      className={cn(
                        "rounded-2xl px-3 py-2 text-sm leading-relaxed",
                        isMine
                          ? "rounded-br-md bg-emerald-600 text-white"
                          : "rounded-bl-md bg-slate-800 text-slate-100",
                      )}
                    >
                      {payload.text}
                      {payload.aiPersona && isMine ? (
                        <span className="mt-1 block text-[10px] font-medium text-emerald-100/90">
                          🤖 AI Persona Active
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
                <span className="text-[10px] text-muted-foreground">
                  {formatMessageTime(message.created_at)}
                </span>
              </div>
            );
          })
        )}
      </div>

      {typingName ? (
        <p className="px-4 pb-1 text-xs text-muted-foreground">{typingName} is typing…</p>
      ) : null}

      {pendingAttachments.some((item) => item.status === "compressing") ? (
        <p className="mx-3 mb-1 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] text-emerald-200">
          <Loader2 className="h-3 w-3 animate-spin" />
          {pendingAttachments.find((item) => item.status === "compressing")?.statusLabel ??
            "Optimizing media…"}
        </p>
      ) : null}

      <ChatAttachmentPreviewBar
        items={pendingAttachments}
        isProcessing={isSending}
        onRemove={(key) =>
          setPendingAttachments((current) => current.filter((item) => item.key !== key))
        }
      />

      <div className="flex items-end gap-1 border-t border-slate-800 px-3 py-3">
        <input
          ref={fileRef}
          type="file"
          multiple
          className="hidden"
          accept="image/*,video/*,.gif,.pdf,.doc,.docx,.zip,application/pdf"
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            if (files.length) enqueueAttachmentUploads(files);
            event.target.value = "";
          }}
        />
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="shrink-0 text-slate-400 hover:text-emerald-400"
          onClick={() => fileRef.current?.click()}
          aria-label="Attach files"
        >
          <Paperclip className="h-4 w-4" />
        </Button>

        <EmojiPicker label="Emoji" icon={Smile} symbols={QUICK_EMOJIS} onPick={appendEmoji} />
        <EmojiPicker label="Stickers" icon={Sticker} symbols={STICKERS} onPick={appendEmoji} large />

        <Textarea
          ref={draftTextareaRef}
          value={draft}
          rows={1}
          onChange={(event) => {
            handleDraftChange(event.target.value);
            adjustDraftTextareaHeight(event.target);
          }}
          placeholder="Write a message…"
          className="custom-scrollbar max-h-[72px] min-h-10 resize-none overflow-y-auto border-slate-700 bg-slate-900/80 py-2 leading-5 shadow-none focus-visible:ring-emerald-500/40"
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void handleSend();
            }
          }}
          disabled={isLoading || isSending}
        />
        <Button
          size="icon"
          className="shrink-0 bg-emerald-600 hover:bg-emerald-500"
          disabled={
            isLoading ||
            isSending ||
            (!draft.trim() && pendingAttachments.length === 0) ||
            pendingAttachments.some(
              (item) => item.status === "uploading" || item.status === "compressing",
            )
          }
          onClick={() => void handleSend()}
          aria-label="Send message"
        >
          {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </div>
    </div>
  );
}

function EmojiPicker({
  label,
  icon: Icon,
  symbols,
  onPick,
  large = false,
}: {
  label: string;
  icon: typeof Smile;
  symbols: string[];
  onPick: (symbol: string) => void;
  large?: boolean;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="shrink-0 text-slate-400 hover:text-cyan-400"
          aria-label={label}
        >
          <Icon className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-64 border-slate-700 bg-slate-950 p-2"
      >
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <div className="grid grid-cols-6 gap-1">
          {symbols.map((symbol) => (
            <button
              key={symbol}
              type="button"
              className={cn(
                "rounded-md hover:bg-slate-800",
                large ? "text-2xl leading-none p-1.5" : "text-lg p-1",
              )}
              onClick={() => onPick(symbol)}
            >
              {symbol}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
