import { createServerFn } from "@tanstack/react-start";
import { GoogleGenAI } from "@google/genai";
import { getGeminiApiKey } from "@/lib/server-env";

function extractData(ctx: unknown): Record<string, unknown> {
  if (ctx && typeof ctx === "object" && "data" in ctx) {
    const data = (ctx as { data: unknown }).data;
    if (data && typeof data === "object") return data as Record<string, unknown>;
  }
  return {};
}

export interface ChatPersonaReplyInput {
  userDisplayName: string;
  userContext?: string;
  personaInstructions?: string;
  conversationTitle: string;
  incomingMessage: string;
  history: { role: "self" | "peer"; content: string }[];
}

function buildFallbackReply(input: ChatPersonaReplyInput): string {
  const snippet = input.incomingMessage.trim().slice(0, 120);
  return `Thanks for sharing${snippet ? ` — I saw your note about "${snippet}"` : ""}. I'll follow up with more detail soon.`;
}

interface PersonaSentiment {
  label: string;
  urgency: "low" | "medium" | "high";
  replyTone: string;
}

async function analyzeIncomingSentiment(
  ai: GoogleGenAI,
  incomingMessage: string,
): Promise<PersonaSentiment | null> {
  const trimmed = incomingMessage.trim();
  if (!trimmed) return null;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Analyze this chat message for auto-reply tone. Message:\n"""${trimmed.slice(0, 800)}"""\n\nReturn ONLY valid JSON: {"label":"positive|neutral|negative|question|urgent","urgency":"low|medium|high","replyTone":"one short phrase for how the user should sound"}`,
            },
          ],
        },
      ],
    });

    const raw = (response.text ?? "").trim();
    const jsonStart = raw.indexOf("{");
    const jsonEnd = raw.lastIndexOf("}");
    if (jsonStart === -1 || jsonEnd === -1) return null;
    const parsed = JSON.parse(raw.slice(jsonStart, jsonEnd + 1)) as Partial<PersonaSentiment>;
    const urgency =
      parsed.urgency === "high" || parsed.urgency === "medium" || parsed.urgency === "low"
        ? parsed.urgency
        : "low";
    return {
      label: String(parsed.label ?? "neutral").slice(0, 40),
      urgency,
      replyTone: String(parsed.replyTone ?? "warm and concise").slice(0, 120),
    };
  } catch {
    return null;
  }
}

export const generateChatPersonaReplyServer = createServerFn({ method: "POST" }).handler(
  async (ctx): Promise<{ reply: string }> => {
    const data = extractData(ctx);
    const input: ChatPersonaReplyInput = {
      userDisplayName: String(data.userDisplayName ?? "Member"),
      userContext: data.userContext ? String(data.userContext) : undefined,
      personaInstructions: data.personaInstructions
        ? String(data.personaInstructions).slice(0, 4000)
        : undefined,
      conversationTitle: String(data.conversationTitle ?? "Chat"),
      incomingMessage: String(data.incomingMessage ?? ""),
      history: Array.isArray(data.history)
        ? (data.history as ChatPersonaReplyInput["history"])
        : [],
    };

    if (!input.incomingMessage.trim()) {
      return { reply: "Got it — I'll get back to you shortly." };
    }

    const apiKey = getGeminiApiKey();
    if (!apiKey) {
      return { reply: buildFallbackReply(input) };
    }

    const ai = new GoogleGenAI({ apiKey });
    const sentiment = await analyzeIncomingSentiment(ai, input.incomingMessage);

    const historyBlock = input.history
      .slice(-12)
      .map((line) => `${line.role === "self" ? input.userDisplayName : "Peer"}: ${line.content}`)
      .join("\n");

    const sentimentBlock = sentiment
      ? `Sentiment analysis: ${sentiment.label}, urgency ${sentiment.urgency}. Reply tone: ${sentiment.replyTone}.`
      : "Sentiment analysis: neutral, low urgency. Reply tone: warm and concise.";

    const personaBlock = input.personaInstructions?.trim()
      ? `\nCustom persona instructions:\n${input.personaInstructions.trim()}\n`
      : "";

    const prompt = `You are writing a single chat reply AS ${input.userDisplayName} (AI persona mode on Pivoton).
Write in first person as this user. Adapt empathy and energy to the sentiment analysis. No markdown.
${personaBlock}
User context: ${input.userContext ?? "Pivoton member"}
Conversation: ${input.conversationTitle}
${sentimentBlock}

Recent history:
${historyBlock || "(no prior messages)"}

Latest incoming message to respond to:
${input.incomingMessage}

Return ONLY the reply text (1-3 short sentences). Do not mention you are an AI.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
    });

    const reply = (response.text ?? "").trim();
    if (!reply) return { reply: buildFallbackReply(input) };
    return { reply: reply.slice(0, 1200) };
  },
);
