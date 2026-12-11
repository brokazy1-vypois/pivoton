import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, MessageCirclePlus, UserRoundPlus, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { parseChatMessageContent } from "@/lib/chat-message-payload";
import {
  searchMembersForMessaging,
  type MemberSearchResult,
} from "@/lib/chat-member-search";
import { cn } from "@/lib/utils";
import { ChatPersonaToggle } from "@/components/chat/message-center/ChatPersonaToggle";
import {
  ChatPersonaPromptModal,
  PersonaPromptConfigureLink,
} from "@/components/chat/message-center/ChatPersonaPromptModal";
import type { ChatPeer } from "@/types/chat";
import {
  countUnreadMessages,
  getConversationDisplayTitle,
  getConversationLastMessage,
} from "@/services/chat";
import type { ChatConversation } from "@/types/chat";

interface ChatSidebarProps {
  conversations: ChatConversation[];
  selectedId: string | null;
  currentUserId: string;
  loading?: boolean;
  filter: string;
  onFilterChange: (value: string) => void;
  onSelect: (conversationId: string) => void;
  onCreateGroup: () => void;
  onStartDirectChat: (peer: ChatPeer) => void;
  globalAiPersona: boolean;
  onGlobalAiPersonaChange: (enabled: boolean) => void;
  globalPersonaPrompt: string;
  onGlobalPersonaPromptSave: (prompt: string) => void;
}

function previewText(content: string): string {
  const payload = parseChatMessageContent(content);
  if (payload.attachments.length > 0 && !payload.text) {
    const first = payload.attachments[0]!;
    if (first.kind === "image" || first.kind === "gif") return "📷 Photo";
    if (first.kind === "video") return "🎬 Video";
    return `📎 ${first.name}`;
  }
  return payload.text || "Attachment";
}

function formatRelative(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  }
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function ChatSidebar({
  conversations,
  selectedId,
  currentUserId,
  loading,
  filter,
  onFilterChange,
  onSelect,
  onCreateGroup,
  onStartDirectChat,
  globalAiPersona,
  onGlobalAiPersonaChange,
  globalPersonaPrompt,
  onGlobalPersonaPromptSave,
}: ChatSidebarProps) {
  const [memberResults, setMemberResults] = useState<MemberSearchResult[]>([]);
  const [memberLoading, setMemberLoading] = useState(false);
  const [globalPromptModalOpen, setGlobalPromptModalOpen] = useState(false);

  const normalizedFilter = filter.trim().toLowerCase();

  useEffect(() => {
    if (!normalizedFilter) {
      setMemberResults([]);
      return;
    }

    let cancelled = false;
    setMemberLoading(true);
    void searchMembersForMessaging(currentUserId, filter).then((results) => {
      if (!cancelled) {
        setMemberResults(results);
        setMemberLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [currentUserId, filter, normalizedFilter]);
  const filtered = conversations.filter((conversation) => {
    if (!normalizedFilter) return true;
    const title = getConversationDisplayTitle(conversation, currentUserId).toLowerCase();
    const participantMatch = conversation.participants?.some(
      (p) =>
        p.display_name.toLowerCase().includes(normalizedFilter) ||
        p.user_id.toLowerCase().includes(normalizedFilter),
    );
    return title.includes(normalizedFilter) || participantMatch;
  });

  return (
    <aside className="flex h-full min-h-0 w-full flex-col border-r border-slate-800 bg-slate-950/50 md:w-72 lg:w-80">
      <div className="shrink-0 border-b border-slate-800 p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-100">Messages</h2>
          <Badge variant="outline" className="border-emerald-500/30 text-[10px] text-emerald-400">
            Live sync
          </Badge>
        </div>
        <Input
          value={filter}
          onChange={(event) => onFilterChange(event.target.value)}
          placeholder="Search chats or member ID…"
          className="h-9 border-slate-700 bg-slate-900/80 text-sm"
        />
        <Button
          type="button"
          size="sm"
          className="mt-2 w-full gap-2 bg-emerald-600 hover:bg-emerald-500"
          onClick={onCreateGroup}
        >
          <MessageCirclePlus className="h-4 w-4" />
          Create group chat
        </Button>
      </div>

      <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto p-2">
        {loading ? (
          <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading conversations…
          </div>
        ) : (
          <>
          {normalizedFilter ? (
            <div className="mb-3 space-y-2 px-1">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-cyan-400/90">
                Start a chat
              </p>
              {memberLoading ? (
                <p className="text-xs text-muted-foreground">Searching members…</p>
              ) : memberResults.length === 0 ? (
                <p className="text-xs text-muted-foreground">No members match this search.</p>
              ) : (
                <ul className="space-y-1">
                  {memberResults.slice(0, 8).map((member) => (
                    <li key={member.userId}>
                      <button
                        type="button"
                        onClick={() =>
                          onStartDirectChat({
                            userId: member.userId,
                            fullName: member.fullName,
                            avatar: member.avatar,
                          })
                        }
                        className="flex w-full items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/50 px-2 py-1.5 text-left hover:border-emerald-500/40"
                      >
                        <UserRoundPlus className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        <span className="min-w-0 flex-1 truncate text-xs font-medium">
                          {member.fullName}
                        </span>
                        <Badge
                          variant="outline"
                          className={cn(
                            "shrink-0 text-[9px]",
                            member.tier === "approved_connection"
                              ? "border-emerald-500/40 text-emerald-400"
                              : "border-slate-600 text-slate-400",
                          )}
                        >
                          {member.tier === "approved_connection" ? "Connected" : "Community"}
                        </Badge>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}

          {filtered.length === 0 && !normalizedFilter ? (
          <p className="px-2 py-8 text-center text-sm text-muted-foreground">
            No conversations yet. Message someone from their profile or create a group.
          </p>
        ) : filtered.length > 0 ? (
          <ul className="space-y-1">
            {filtered.map((conversation) => {
              const last = getConversationLastMessage(conversation.id);
              const unread = countUnreadMessages(conversation.id, currentUserId);
              const isGroup = conversation.kind === "group";
              const title = getConversationDisplayTitle(conversation, currentUserId);

              return (
                <li key={conversation.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(conversation.id)}
                    className={cn(
                      "flex w-full items-start gap-2 rounded-xl px-2.5 py-2 text-left transition",
                      selectedId === conversation.id
                        ? "bg-emerald-500/15 ring-1 ring-emerald-500/30"
                        : "hover:bg-slate-900/80",
                    )}
                  >
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-semibold text-cyan-300">
                      {isGroup ? <Users className="h-4 w-4" /> : title.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium text-slate-100">{title}</span>
                        {last ? (
                          <span className="shrink-0 text-[10px] text-muted-foreground">
                            {formatRelative(last.created_at)}
                          </span>
                        ) : null}
                      </span>
                      <span className="mt-0.5 flex items-center justify-between gap-2">
                        <span className="truncate text-xs text-muted-foreground">
                          {last ? previewText(last.content) : "No messages yet"}
                        </span>
                        {unread > 0 ? (
                          <Badge className="h-5 min-w-5 shrink-0 justify-center bg-emerald-500 px-1.5 text-[10px] text-black">
                            {unread}
                          </Badge>
                        ) : null}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
          </>
        )}
      </div>

      <div className="shrink-0 border-t border-slate-800 bg-slate-950/80 p-3">
        <ChatPersonaToggle
          label="Global AI auto-reply"
          checked={globalAiPersona}
          onCheckedChange={onGlobalAiPersonaChange}
        />
        <p className="mt-1.5 text-[10px] leading-snug text-muted-foreground">
          Turning on enables AI auto-reply for every chat at once. You can still turn off individual
          threads in each conversation header.
        </p>
        <PersonaPromptConfigureLink onClick={() => setGlobalPromptModalOpen(true)}>
          ⚙️ Configure default AI persona
        </PersonaPromptConfigureLink>
      </div>

      <ChatPersonaPromptModal
        open={globalPromptModalOpen}
        onOpenChange={setGlobalPromptModalOpen}
        title="Global AI persona settings"
        description="Baseline tone, background, and rules for auto-replies in every chat. Per-chat prompts can override these."
        value={globalPersonaPrompt}
        onSave={(prompt) => {
          onGlobalPersonaPromptSave(prompt);
          toast.success("Default AI persona saved");
        }}
      />
    </aside>
  );
}
