import { SEED_USERS } from "@/data/seed-hope-posts";
import type { ChatPeer } from "@/types/chat";

export type AssistantNavigateTarget = {
  to: "/feed" | "/brokers" | "/marketplace" | "/wallet" | "/dashboard" | "/shop" | "/loans" | "/pricing";
  search?: Record<string, string>;
};

export type ParsedAssistantIntent =
  | { kind: "navigate"; target: AssistantNavigateTarget; acknowledgment: string }
  | { kind: "open_chat"; peer: ChatPeer; acknowledgment: string }
  | { kind: "list_alerts"; acknowledgment: string }
  | { kind: "list_signals"; acknowledgment: string }
  | { kind: "help"; acknowledgment: string }
  | { kind: "unknown"; acknowledgment: string };

function normalize(input: string): string {
  return input.trim().toLowerCase();
}

function findMemberByName(query: string): ChatPeer | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;

  const seed = SEED_USERS.find(
    (user) =>
      user.fullName.toLowerCase().includes(q) ||
      user.fullName.toLowerCase().split(" ").some((part) => part.startsWith(q)),
  );
  if (seed) {
    return {
      userId: seed.id,
      fullName: seed.fullName,
      avatar: seed.avatar,
    };
  }
  return null;
}

function extractChatTarget(text: string): string | null {
  const patterns = [
    /(?:open|start|message|chat with)\s+(.+)/i,
    /(?:talk to|dm)\s+(.+)/i,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) return match[1].replace(/[?.!]+$/, "").trim();
  }
  return null;
}

export function parseAssistantIntent(rawInput: string): ParsedAssistantIntent {
  const text = normalize(rawInput);
  if (!text) {
    return {
      kind: "unknown",
      acknowledgment: "Type a command or question — for example: “Open chat with Amelia” or “Go to brokers”.",
    };
  }

  if (/^(help|commands|what can you do)/.test(text)) {
    return {
      kind: "help",
      acknowledgment:
        "I can navigate Pivoton (feed, brokers, wallet, shop…), open chats by name, and summarize chat alerts & broker signals. Try: “Open chat with Daniel”, “Show my alerts”, or “Go to contact search”.",
    };
  }

  if (/alert|notification|unread|recent alert/.test(text)) {
    return {
      kind: "list_alerts",
      acknowledgment: "Here are your latest alerts from chat and the platform:",
    };
  }

  if (/stock signal|trading signal|broker signal|today'?s signal/.test(text)) {
    return {
      kind: "list_signals",
      acknowledgment: "Recent broker / trading signals:",
    };
  }

  if (/contact search|member map|map search|nearby member/.test(text)) {
    return {
      kind: "navigate",
      target: { to: "/feed", search: { tab: "contact-search" } },
      acknowledgment: "Opening Contact Search on the Hope Feed map.",
    };
  }

  const routeMap: Array<{ pattern: RegExp; target: AssistantNavigateTarget; label: string }> = [
    { pattern: /\b(hope feed|feed|timeline|messages)\b/, target: { to: "/feed", search: { tab: "feed" } }, label: "Hope Feed" },
    { pattern: /\b(broker|signal|join room)\b/, target: { to: "/brokers" }, label: "Brokers" },
    { pattern: /\bmarketplace\b/, target: { to: "/marketplace" }, label: "Marketplace" },
    { pattern: /\bwallet\b/, target: { to: "/wallet" }, label: "Wallet" },
    { pattern: /\bdashboard\b/, target: { to: "/dashboard" }, label: "Dashboard" },
    { pattern: /\bshop|shopping\b/, target: { to: "/shop" }, label: "Shop" },
    { pattern: /\bloan\b/, target: { to: "/loans" }, label: "Loans" },
    { pattern: /\bpricing|premium\b/, target: { to: "/pricing" }, label: "Pricing" },
  ];

  if (/\b(open|go to|navigate|take me|show)\b/.test(text)) {
    for (const entry of routeMap) {
      if (entry.pattern.test(text)) {
        return {
          kind: "navigate",
          target: entry.target,
          acknowledgment: `Navigating to ${entry.label}.`,
        };
      }
    }
  }

  const chatTarget = extractChatTarget(rawInput);
  if (chatTarget) {
    const peer = findMemberByName(chatTarget);
    if (peer) {
      return {
        kind: "open_chat",
        peer,
        acknowledgment: `Opening Message Center with ${peer.fullName}.`,
      };
    }
    return {
      kind: "unknown",
      acknowledgment: `I couldn't find “${chatTarget}”. Try a full name from your network (e.g. Amelia Roux, Daniel Okafor).`,
    };
  }

  return {
    kind: "unknown",
    acknowledgment:
      "I didn't recognize that command. Try “Open chat with Amelia”, “Show my alerts”, or “Go to wallet”. Say “help” for more.",
  };
}
