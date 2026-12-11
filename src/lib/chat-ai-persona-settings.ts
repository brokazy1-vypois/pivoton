const GLOBAL_KEY = "pivoton-chat-ai-persona-global";
const PER_CHAT_KEY = "pivoton-chat-ai-persona-per-chat";
const GLOBAL_PROMPT_KEY = "pivoton-chat-ai-persona-global-prompt";
const LOCAL_PROMPTS_KEY = "pivoton-chat-ai-persona-local-prompts";

export function readGlobalAiPersonaEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(GLOBAL_KEY) === "true";
  } catch {
    return false;
  }
}

export function writeGlobalAiPersonaEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(GLOBAL_KEY, enabled ? "true" : "false");
  } catch {
    // Ignore quota errors for toggle prefs.
  }
}

export function readPerChatAiPersonaMap(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(PER_CHAT_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export function writePerChatAiPersonaMap(map: Record<string, boolean>): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PER_CHAT_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota errors for toggle prefs.
  }
}

/** Per-chat AI auto-reply: only `true` enables auto-reply; `false` is an explicit opt-out. */
export function readPerChatAiPersonaEnabled(conversationId: string): boolean {
  return readPerChatAiPersonaMap()[conversationId] === true;
}

export function writePerChatAiPersonaEnabled(conversationId: string, enabled: boolean): void {
  const map = readPerChatAiPersonaMap();
  map[conversationId] = enabled;
  writePerChatAiPersonaMap(map);
}

export function enableAiPersonaForConversationIds(
  conversationIds: string[],
  existing: Record<string, boolean> = readPerChatAiPersonaMap(),
): Record<string, boolean> {
  const next = { ...existing };
  for (const id of conversationIds) {
    if (id) next[id] = true;
  }
  writePerChatAiPersonaMap(next);
  return next;
}

export function isAiPersonaActiveForConversation(
  conversationId: string,
  perChatMap: Record<string, boolean>,
): boolean {
  return perChatMap[conversationId] === true;
}

export function readGlobalPersonaPrompt(): string {
  if (typeof window === "undefined") return "";
  try {
    return localStorage.getItem(GLOBAL_PROMPT_KEY)?.trim() ?? "";
  } catch {
    return "";
  }
}

export function writeGlobalPersonaPrompt(prompt: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(GLOBAL_PROMPT_KEY, prompt.trim());
  } catch {
    // Ignore quota errors.
  }
}

export function readLocalPersonaPrompts(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(LOCAL_PROMPTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    return typeof parsed === "object" && parsed ? parsed : {};
  } catch {
    return {};
  }
}

export function writeLocalPersonaPrompts(map: Record<string, string>): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_PROMPTS_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota errors.
  }
}

export function writeLocalPersonaPrompt(conversationId: string, prompt: string): void {
  const map = readLocalPersonaPrompts();
  const trimmed = prompt.trim();
  if (trimmed) map[conversationId] = trimmed;
  else delete map[conversationId];
  writeLocalPersonaPrompts(map);
}

/** Merged instructions for the LLM — local overrides global on conflict. */
export function mergePersonaPromptsForLlm(globalPrompt: string, localPrompt?: string): string {
  const global = globalPrompt.trim();
  const local = localPrompt?.trim() ?? "";
  const blocks: string[] = [];
  if (global) {
    blocks.push(`Global default persona (baseline for all chats):\n${global}`);
  }
  if (local) {
    blocks.push(
      `This conversation — follow these instructions; where they conflict with global defaults, prefer these:\n${local}`,
    );
  }
  return blocks.join("\n\n");
}
