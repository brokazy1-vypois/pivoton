import { generateChatPersonaReplyServer } from "@/lib/chat-ai-persona.server";
import type { ChatMessage } from "@/types/chat";
import { parseChatMessageContent } from "@/lib/chat-message-payload";

export async function generateChatPersonaReply(input: {
  userDisplayName: string;
  userContext?: string;
  personaInstructions?: string;
  conversationTitle: string;
  incomingMessage: ChatMessage;
  history: ChatMessage[];
  currentUserId: string;
}): Promise<string> {
  const incomingPayload = parseChatMessageContent(input.incomingMessage.content);
  const history = input.history.slice(-12).map((message) => ({
    role: (message.sender_id === input.currentUserId ? "self" : "peer") as "self" | "peer",
    content: parseChatMessageContent(message.content).text || message.content.slice(0, 500),
  }));

  const result = await generateChatPersonaReplyServer({
    data: {
      userDisplayName: input.userDisplayName,
      userContext: input.userContext,
      personaInstructions: input.personaInstructions,
      conversationTitle: input.conversationTitle,
      incomingMessage: incomingPayload.text || input.incomingMessage.content,
      history,
    },
  });

  return result.reply;
}
