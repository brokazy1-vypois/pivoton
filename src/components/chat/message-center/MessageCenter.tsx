import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ChatSidebar } from "@/components/chat/message-center/ChatSidebar";
import { ConversationWindow } from "@/components/chat/message-center/ConversationWindow";
import { CreateGroupModal } from "@/components/chat/message-center/CreateGroupModal";
import { useAuth } from "@/context/AuthContext";
import { useChat } from "@/context/ChatContext";
import {
  enableAiPersonaForConversationIds,
  readGlobalAiPersonaEnabled,
  readGlobalPersonaPrompt,
  readLocalPersonaPrompts,
  readPerChatAiPersonaMap,
  writeGlobalAiPersonaEnabled,
  writeGlobalPersonaPrompt,
  writeLocalPersonaPrompt,
  writePerChatAiPersonaEnabled,
} from "@/lib/chat-ai-persona-settings";
import {
  createGroupConversation,
  fetchUserConversations,
  getOrCreateDirectConversation,
} from "@/services/chat";
import type { ChatConversation, ChatPeer } from "@/types/chat";

interface MessageCenterProps {
  bootstrapPeer?: ChatPeer | null;
  bootstrapConversationId?: string | null;
  onConversationIdChange?: (conversationId: string | null) => void;
  onConversationsChange?: () => void;
}

export function MessageCenter({
  bootstrapPeer,
  bootstrapConversationId,
  onConversationIdChange,
  onConversationsChange,
}: MessageCenterProps) {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(bootstrapConversationId ?? null);
  const [sidebarFilter, setSidebarFilter] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [fallbackConversation, setFallbackConversation] = useState<ChatConversation | null>(null);
  const [globalAiPersona, setGlobalAiPersona] = useState(() => readGlobalAiPersonaEnabled());
  /** chatId → AI auto-reply enabled (true) or explicitly off (false). */
  const [chatSettings, setChatSettings] = useState(() => readPerChatAiPersonaMap());
  const [globalPersonaPrompt, setGlobalPersonaPrompt] = useState(() => readGlobalPersonaPrompt());
  const [localPersonaPrompts, setLocalPersonaPrompts] = useState(() => readLocalPersonaPrompts());

  const currentPeer: ChatPeer | null = useMemo(() => {
    if (!user) return null;
    return {
      userId: user.id,
      fullName: user.fullName,
      avatar: user.avatar ?? user.fullName.slice(0, 2).toUpperCase(),
    };
  }, [user]);

  const refreshConversations = useCallback(async () => {
    if (!user) return;
    setLoadingList(true);
    try {
      const list = await fetchUserConversations(user.id);
      setConversations(list);
      onConversationsChange?.();
    } finally {
      setLoadingList(false);
    }
  }, [user, onConversationsChange]);

  useEffect(() => {
    void refreshConversations();
  }, [refreshConversations]);

  useEffect(() => {
    if (bootstrapConversationId) {
      setSelectedId(bootstrapConversationId);
    }
  }, [bootstrapConversationId]);

  useEffect(() => {
    if (!bootstrapPeer || !currentPeer || bootstrapConversationId) return;

    let cancelled = false;
    void getOrCreateDirectConversation(currentPeer, bootstrapPeer)
      .then((conversation) => {
        if (cancelled) return;
        setFallbackConversation(conversation);
        setSelectedId(conversation.id);
        onConversationIdChange?.(conversation.id);
        void refreshConversations();
      })
      .catch((error) => {
        toast.error(error instanceof Error ? error.message : "Could not open chat.");
      });

    return () => {
      cancelled = true;
    };
  }, [
    bootstrapPeer,
    bootstrapConversationId,
    currentPeer,
    onConversationIdChange,
    refreshConversations,
  ]);

  const selectedConversation =
    conversations.find((conversation) => conversation.id === selectedId) ??
    (fallbackConversation?.id === selectedId ? fallbackConversation : null);

  const handleStartDirectChat = async (peer: ChatPeer) => {
    if (!currentPeer) return;
    try {
      const conversation = await getOrCreateDirectConversation(currentPeer, peer);
      setFallbackConversation(conversation);
      setSelectedId(conversation.id);
      onConversationIdChange?.(conversation.id);
      setSidebarFilter("");
      await refreshConversations();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not start chat.");
    }
  };

  const handleSelect = (conversationId: string) => {
    setSelectedId(conversationId);
    onConversationIdChange?.(conversationId);
  };

  const handleCreateGroup = async (title: string, members: ChatPeer[]) => {
    if (!currentPeer) return;
    const conversation = await createGroupConversation(currentPeer, members, title);
    await refreshConversations();
    setSelectedId(conversation.id);
    onConversationIdChange?.(conversation.id);
    toast.success("Group chat created");
  };

  const allConversationIds = useMemo(() => {
    const ids = new Set(conversations.map((conversation) => conversation.id));
    if (fallbackConversation?.id) ids.add(fallbackConversation.id);
    return Array.from(ids);
  }, [conversations, fallbackConversation?.id]);

  const handleGlobalAiPersonaChange = useCallback(
    (enabled: boolean) => {
      setGlobalAiPersona(enabled);
      writeGlobalAiPersonaEnabled(enabled);
      if (!enabled) return;

      setChatSettings((current) => enableAiPersonaForConversationIds(allConversationIds, current));
      toast.message("AI auto-reply enabled for all chats", {
        description: "Turn off any thread individually to opt out of that conversation.",
      });
    },
    [allConversationIds],
  );

  const handleLocalAiPersonaChange = useCallback((conversationId: string, enabled: boolean) => {
    writePerChatAiPersonaEnabled(conversationId, enabled);
    setChatSettings((current) => ({ ...current, [conversationId]: enabled }));
  }, []);

  if (!user || !currentPeer) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">
        Sign in to use messaging.
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
      <ChatSidebar
        conversations={conversations}
        selectedId={selectedId}
        currentUserId={user.id}
        loading={loadingList}
        filter={sidebarFilter}
        onFilterChange={setSidebarFilter}
        onSelect={handleSelect}
        onCreateGroup={() => setGroupModalOpen(true)}
        onStartDirectChat={(peer) => void handleStartDirectChat(peer)}
        globalAiPersona={globalAiPersona}
        onGlobalAiPersonaChange={handleGlobalAiPersonaChange}
        globalPersonaPrompt={globalPersonaPrompt}
        onGlobalPersonaPromptSave={(prompt) => {
          writeGlobalPersonaPrompt(prompt);
          setGlobalPersonaPrompt(prompt);
        }}
      />
      <ConversationWindow
        conversation={selectedConversation}
        currentUser={currentPeer}
        userPersonaContext={
          user
            ? `Member ${user.fullName}${user.email ? ` (${user.email})` : ""} on Pivoton — friendly, professional fintech community voice.`
            : undefined
        }
        chatAiEnabled={
          selectedConversation ? chatSettings[selectedConversation.id] === true : false
        }
        onChatAiEnabledChange={(enabled) => {
          if (!selectedConversation) return;
          handleLocalAiPersonaChange(selectedConversation.id, enabled);
        }}
        globalPersonaPrompt={globalPersonaPrompt}
        localPersonaPrompt={
          selectedConversation ? (localPersonaPrompts[selectedConversation.id] ?? "") : ""
        }
        onLocalPersonaPromptSave={(prompt) => {
          if (!selectedConversation) return;
          writeLocalPersonaPrompt(selectedConversation.id, prompt);
          setLocalPersonaPrompts((current) => {
            const next = { ...current };
            if (prompt.trim()) next[selectedConversation.id] = prompt.trim();
            else delete next[selectedConversation.id];
            return next;
          });
        }}
        onActivity={() => void refreshConversations()}
      />

      <CreateGroupModal
        open={groupModalOpen}
        onOpenChange={setGroupModalOpen}
        currentUserId={user.id}
        onCreate={handleCreateGroup}
      />
    </div>
  );
}

/** Sheet-friendly wrapper wired to global chat context. */
export function MessageCenterFromContext() {
  const { activeChat, setConversationId } = useChat();

  return (
    <MessageCenter
      bootstrapPeer={activeChat?.peer ?? null}
      bootstrapConversationId={activeChat?.conversationId ?? null}
      onConversationIdChange={(conversationId) => {
        if (conversationId) setConversationId(conversationId);
      }}
    />
  );
}
