import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Bell, ChevronDown, Loader2, Send, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { useChat } from "@/context/ChatContext";
import {
  collectAssistantNotifications,
  type AssistantNotification,
} from "@/lib/global-ai-assistant-notifications";
import {
  parseAssistantIntent,
  type AssistantNavigateTarget,
} from "@/lib/global-ai-assistant-intents";

interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const HOVER_ZONE_SIZE_PX = 112;

function formatNotificationList(notifications: AssistantNotification[]): string {
  const top = notifications.slice(0, 8);
  if (top.length === 0) return "No alerts right now.";
  return top
    .map((item) => {
      const prefix =
        item.kind === "chat" ? "💬" : item.kind === "signal" ? "📈" : "✨";
      return `${prefix} ${item.title} — ${item.body}`;
    })
    .join("\n");
}

export function GlobalAIAssistant() {
  const { user } = useAuth();
  const { openChat } = useChat();
  const navigate = useNavigate();

  const [hoverHot, setHoverHot] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Pivoton AI Control Center — ask me to navigate, open chats, or review alerts across messaging, brokers, and the feed.",
    },
  ]);

  const hideOrbTimerRef = useRef<number | null>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const [alertsExpanded, setAlertsExpanded] = useState(true);

  const notifications = useMemo(
    () => collectAssistantNotifications(user?.id ?? null),
    [user?.id, panelOpen],
  );

  const unreadChatCount = useMemo(
    () => notifications.filter((n) => n.kind === "chat").length,
    [notifications],
  );

  const alertNotifications = useMemo(
    () => notifications.filter((n) => n.kind !== "system"),
    [notifications],
  );

  useEffect(() => {
    const node = chatScrollRef.current;
    if (!node) return;
    node.scrollTop = node.scrollHeight;
  }, [messages, isBusy, panelOpen]);

  const showOrb = hoverHot || panelOpen;

  const scheduleHideOrb = useCallback(() => {
    if (panelOpen) return;
    if (hideOrbTimerRef.current !== null) window.clearTimeout(hideOrbTimerRef.current);
    hideOrbTimerRef.current = window.setTimeout(() => setHoverHot(false), 400);
  }, [panelOpen]);

  const activateHoverZone = useCallback(() => {
    if (hideOrbTimerRef.current !== null) window.clearTimeout(hideOrbTimerRef.current);
    setHoverHot(true);
  }, []);

  useEffect(() => {
    return () => {
      if (hideOrbTimerRef.current !== null) window.clearTimeout(hideOrbTimerRef.current);
    };
  }, []);

  const runIntent = useCallback(
    async (input: string) => {
      const intent = parseAssistantIntent(input);

      switch (intent.kind) {
        case "navigate":
          await navigate({
            to: intent.target.to,
            search: intent.target.search as Record<string, string> | undefined,
          });
          return intent.acknowledgment;
        case "open_chat":
          if (!user) {
            toast.message("Sign in to open chats.");
            return "Please sign in first, then I can open Message Center for you.";
          }
          openChat(intent.peer);
          await navigate({ to: "/feed", search: { tab: "feed" } });
          return intent.acknowledgment;
        case "list_alerts":
          return `${intent.acknowledgment}\n\n${formatNotificationList(notifications)}`;
        case "list_signals": {
          const signals = notifications.filter((n) => n.kind === "signal");
          return `${intent.acknowledgment}\n\n${formatNotificationList(signals)}`;
        }
        case "help":
        case "unknown":
          return intent.acknowledgment;
        default:
          return intent.acknowledgment;
      }
    },
    [navigate, notifications, openChat, user],
  );

  const handleSend = useCallback(async () => {
    const text = draft.trim();
    if (!text || isBusy) return;

    const userMessage: AssistantMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
    };
    setMessages((current) => [...current, userMessage]);
    setDraft("");
    setIsBusy(true);

    try {
      const reply = await runIntent(text);
      setMessages((current) => [
        ...current,
        { id: `assistant-${Date.now()}`, role: "assistant", content: reply },
      ]);
    } finally {
      setIsBusy(false);
    }
  }, [draft, isBusy, runIntent]);

  const openNotification = useCallback(
    async (notification: AssistantNotification) => {
      if (notification.href) {
        await navigate({
          to: notification.href as AssistantNavigateTarget["to"],
          search: notification.search as Record<string, string> | undefined,
        });
      }
      setPanelOpen(true);
    },
    [navigate],
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-50">
      {!panelOpen ? (
        <div
          className="pointer-events-auto absolute bottom-0 right-0"
          style={{ width: HOVER_ZONE_SIZE_PX, height: HOVER_ZONE_SIZE_PX }}
          onMouseEnter={activateHoverZone}
          onMouseLeave={scheduleHideOrb}
          aria-hidden={!showOrb}
        >
          <button
            type="button"
            aria-label="Open Pivoton AI Control Center"
            onClick={() => setPanelOpen(true)}
            className={cn(
              "global-ai-orb absolute bottom-6 right-6 flex h-14 w-14 items-center justify-center rounded-full",
              "border border-cyan-400/40 bg-slate-950/90 shadow-[0_0_28px_rgba(34,211,238,0.45)]",
              "transition-all duration-300 ease-out",
              showOrb ? "scale-100 opacity-100" : "pointer-events-none scale-75 opacity-0",
            )}
          >
            <Sparkles className="h-6 w-6 text-cyan-300" />
            {unreadChatCount > 0 ? (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-black">
                {unreadChatCount > 9 ? "9+" : unreadChatCount}
              </span>
            ) : null}
          </button>
        </div>
      ) : null}

      {panelOpen ? (
        <div
          role="dialog"
          aria-label="AI Control Center"
          aria-modal="false"
          className={cn(
            "pointer-events-auto fixed bottom-6 right-6 flex flex-col overflow-hidden",
            "h-[600px] max-h-[85vh] w-[420px] max-w-[90vw] rounded-2xl",
            "border border-slate-700/80 bg-slate-900/95 shadow-2xl",
            "animate-in slide-in-from-bottom-4 fade-in duration-200",
          )}
        >
          <header className="relative shrink-0 border-b border-slate-800 px-4 py-3 pr-12 text-left">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-100">
              <Sparkles className="h-4 w-4 text-cyan-400" />
              AI Control Center
            </h2>
            <p className="text-xs text-muted-foreground">
              Master commands, navigation, and unified notifications across Pivoton.
            </p>
            <button
              type="button"
              aria-label="Close AI Control Center"
              onClick={() => setPanelOpen(false)}
              className="absolute right-3 top-3 rounded-md p-1 text-muted-foreground transition hover:bg-slate-800 hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <Collapsible
            open={alertsExpanded}
            onOpenChange={setAlertsExpanded}
            className="shrink-0 border-b border-slate-800"
          >
            <CollapsibleTrigger asChild>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left transition hover:bg-slate-900/50"
              >
                <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-cyan-400/90">
                  <Bell className="h-3 w-3" />
                  Recent alerts &amp; notifications ({alertNotifications.length})
                </span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 text-muted-foreground transition-transform",
                    alertsExpanded && "rotate-180",
                  )}
                />
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <ul className="max-h-36 space-y-2 overflow-y-auto px-4 pb-3 custom-scrollbar">
                {alertNotifications.slice(0, 8).map((notification) => (
                  <li key={notification.id}>
                    <button
                      type="button"
                      onClick={() => void openNotification(notification)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-900/60 px-2.5 py-2 text-left transition hover:border-cyan-500/30"
                    >
                      <p className="text-xs font-medium text-slate-100">{notification.title}</p>
                      <p className="text-[10px] text-muted-foreground">{notification.body}</p>
                    </button>
                  </li>
                ))}
              </ul>
            </CollapsibleContent>
          </Collapsible>

          <div className="flex min-h-0 flex-1 flex-col">
            <div
              ref={chatScrollRef}
              className="flex-1 space-y-3 overflow-y-auto p-4 custom-scrollbar"
            >
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={cn(
                    "max-w-[92%] rounded-2xl px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap",
                    message.role === "user"
                      ? "ml-auto bg-emerald-600 text-white"
                      : "bg-slate-900 text-slate-100 ring-1 ring-slate-800",
                  )}
                >
                  {message.content}
                </div>
              ))}
              {isBusy ? (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Thinking…
                </div>
              ) : null}
            </div>

            <div className="shrink-0 border-t border-slate-800 p-3">
              <form
                className="flex gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleSend();
                }}
              >
                <Input
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder='Try "Open chat with Amelia" or "Show my alerts"'
                  className="border-slate-700 bg-slate-900 text-sm"
                  disabled={isBusy}
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={isBusy || !draft.trim()}
                  className="shrink-0 bg-emerald-600 hover:bg-emerald-500"
                >
                  {isBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </form>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
