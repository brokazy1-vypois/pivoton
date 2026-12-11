import { SEED_RECOMMENDATIONS } from "@/data/seed-recommendations";
import {
  countUnreadMessages,
  getConversationDisplayTitle,
  readLocalConversationsForAlerts,
} from "@/services/chat";

export type AssistantNotificationKind = "chat" | "signal" | "system";

export interface AssistantNotification {
  id: string;
  kind: AssistantNotificationKind;
  title: string;
  body: string;
  createdAt: string;
  href?: string;
  search?: Record<string, string>;
  actionLabel?: string;
}

export function collectAssistantNotifications(userId: string | null): AssistantNotification[] {
  const items: AssistantNotification[] = [];

  if (userId) {
    const conversations = readLocalConversationsForAlerts(userId);
    for (const conversation of conversations) {
      const unread = countUnreadMessages(conversation.id, userId);
      if (unread <= 0) continue;
      items.push({
        id: `chat-${conversation.id}`,
        kind: "chat",
        title: getConversationDisplayTitle(conversation, userId),
        body: `${unread} unread message${unread === 1 ? "" : "s"}`,
        createdAt: conversation.updated_at ?? new Date().toISOString(),
        href: "/feed",
        search: { tab: "feed" },
        actionLabel: "Open messages",
      });
    }
  }

  const signals = [...SEED_RECOMMENDATIONS]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  for (const signal of signals) {
    items.push({
      id: `signal-${signal.id}`,
      kind: "signal",
      title: `${signal.ticker} · ${signal.brokerName}`,
      body: `${signal.status} @ $${signal.purchasePrice.toFixed(2)}`,
      createdAt: signal.createdAt,
      href: "/brokers",
      actionLabel: "View brokers",
    });
  }

  items.push({
    id: "system-ai-hub",
    kind: "system",
    title: "Pivoton AI Control Center",
    body: "Use natural language to jump anywhere in the app or review alerts here.",
    createdAt: new Date().toISOString(),
  });

  return items.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}
