import { useState } from "react";
import { toast } from "sonner";
import { ChatPersonaToggle } from "@/components/chat/message-center/ChatPersonaToggle";
import {
  ChatPersonaPromptModal,
  PersonaPromptConfigureLink,
} from "@/components/chat/message-center/ChatPersonaPromptModal";
import type { ChatConversation } from "@/types/chat";

interface ConversationHeaderProps {
  conversation: ChatConversation;
  title: string;
  chatAiEnabled: boolean;
  onChatAiEnabledChange: (enabled: boolean) => void;
  localPersonaPrompt: string;
  onLocalPersonaPromptSave: (prompt: string) => void;
}

export function ConversationHeader({
  conversation,
  title,
  chatAiEnabled,
  onChatAiEnabledChange,
  localPersonaPrompt,
  onLocalPersonaPromptSave,
}: ConversationHeaderProps) {
  const [localPromptModalOpen, setLocalPromptModalOpen] = useState(false);
  const isGroup = conversation.kind === "group";

  return (
    <header className="relative z-10 flex shrink-0 items-center gap-3 border-b border-slate-800 py-3 pl-4 pr-12">
      <div className="min-w-0 flex-1">
        <h3 className="text-base font-semibold text-slate-100">{title}</h3>
        <p className="text-xs text-muted-foreground">
          {isGroup
            ? `${conversation.participants?.length ?? 0} members · group`
            : "Private conversation · synced in realtime"}
        </p>
      </div>
      <div className="ml-auto w-[min(100%,220px)] shrink-0">
        <ChatPersonaToggle
          label="AI auto-reply"
          checked={chatAiEnabled}
          onCheckedChange={onChatAiEnabledChange}
        />
        <PersonaPromptConfigureLink
          className="justify-end"
          onClick={() => setLocalPromptModalOpen(true)}
        >
          ✏️ Customize prompt for this chat
        </PersonaPromptConfigureLink>
      </div>

      <ChatPersonaPromptModal
        open={localPromptModalOpen}
        onOpenChange={setLocalPromptModalOpen}
        title="Local chat persona prompt"
        description={`Instructions for AI auto-reply in this ${isGroup ? "group" : "direct"} chat only. Overrides global defaults when they conflict.`}
        value={localPersonaPrompt}
        onSave={(prompt) => {
          onLocalPersonaPromptSave(prompt);
          toast.success("Chat persona prompt saved");
        }}
      />
    </header>
  );
}
