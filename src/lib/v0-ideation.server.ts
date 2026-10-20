import { createServerFn } from "@tanstack/react-start";
import { createV0Client, fetchPreview, type ChatsGetPreviewResponse } from "v0";
import { recommendApisFromText } from "@/data/ideation-api-catalog";
import {
  getV0ApiKey,
  getVercelApiToken,
  isV0PlatformConfigured,
} from "@/lib/server-env";
import { ensurePrototypeHtml, injectEnvScript } from "@/lib/prototype-sandbox";
import { v0FilesToCodeBundle, v0FilesToHtmlPreview } from "@/lib/v0-files-to-bundle";
import type {
  IdeationAgentResponse,
  IdeationCodeBundle,
  V0IdeationGenerateRequest,
  V0IdeationModifyRequest,
  V0PlatformStatus,
} from "@/types/ideation";

type V0PreviewCacheEntry = NonNullable<ChatsGetPreviewResponse>;

const previewCache = new Map<string, V0PreviewCacheEntry>();

export function getV0PreviewProxyPath(chatId: string): string {
  return `/api/v0/preview/${encodeURIComponent(chatId)}`;
}

export function getCachedV0Preview(chatId: string): V0PreviewCacheEntry | null {
  return previewCache.get(chatId) ?? null;
}

export function cacheV0Preview(chatId: string, preview: V0PreviewCacheEntry): void {
  previewCache.set(chatId, preview);
}

function extractData(ctx: unknown): Record<string, unknown> {
  if (ctx && typeof ctx === "object" && "data" in ctx) {
    const data = (ctx as { data: unknown }).data;
    if (data && typeof data === "object") return data as Record<string, unknown>;
  }
  return {};
}

function getV0Client() {
  const apiKey = getV0ApiKey();
  if (!apiKey) {
    throw new Error("V0_API_KEY is not configured on the server.");
  }
  return createV0Client({ auth: apiKey });
}

function buildV0SystemPrompt(request: V0IdeationGenerateRequest): string {
  const envKeys = request.activeEnvKeys ?? [];
  const wired = request.mode === "wire_keys" || request.isApiConnected;
  const envBlock =
    envKeys.length > 0
      ? `\nConfigured env keys (read at runtime via window.__PIVOTON_ENV__): ${envKeys.join(", ")}`
      : "";

  return `You are Pivoton Ideation Studio's v0 agent. Build polished React + Tailwind web app prototypes.

Rules:
- Use React and Tailwind CSS with a dark Pivoton theme (#0f172a background, cyan accents) unless the user asks otherwise.
- Never hardcode secrets — read integration credentials from window.__PIVOTON_ENV__ when present.
- Prefer interactive, clickable UI over static mockups.
- When Supabase keys exist in __PIVOTON_ENV__, wire supabase-js from CDN and show connection status.
${wired ? "- Credentials are already configured — do not ask the user to paste API keys again." : ""}
${envBlock}`;
}

function formatUserMessage(request: V0IdeationGenerateRequest): string {
  const history = request.history ?? [];
  const historyBlock = history
    .slice(-6)
    .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
    .join("\n\n");

  const modeHint =
    request.mode === "wire_keys" || request.isApiConnected
      ? `\n[Wire-keys mode] Original MVP: ${request.originalPrompt ?? request.prompt}`
      : "";

  return `${historyBlock ? `${historyBlock}\n\n` : ""}User: ${request.prompt}${modeHint}`;
}

function extractAssistantReply(messages: Array<{ role: string; content: string; parts?: Array<{ type: string; text?: string }> }>): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    const msg = messages[i];
    if (msg.role !== "assistant") continue;
    const fromParts = (msg.parts ?? [])
      .filter((p) => p.type === "text" && p.text?.trim())
      .map((p) => p.text!.trim())
      .join("\n\n");
    if (fromParts) return fromParts;
    if (msg.content?.trim()) return msg.content.trim();
  }
  return "Your v0 prototype was updated. Check the live preview on the right.";
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function pollV0Preview(chatId: string, maxAttempts = 36): Promise<V0PreviewCacheEntry | null> {
  const client = getV0Client();
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const previewResult = await client.chats.getPreview({ chatId });
    if (previewResult.error) {
      throw new Error(previewResult.error.message);
    }
    if (previewResult.data?.url && previewResult.data.token) {
      cacheV0Preview(chatId, previewResult.data);
      return previewResult.data;
    }
    await sleep(attempt < 8 ? 1200 : 2000);
  }
  return null;
}

async function fetchChatFiles(chatId: string): Promise<IdeationCodeBundle> {
  const client = getV0Client();
  const filesResult = await client.chats.getFiles({ chatId });
  if (filesResult.error) {
    throw new Error(filesResult.error.message);
  }
  const files = filesResult.data?.files ?? [];
  return v0FilesToCodeBundle(files);
}

export async function runV0Ideation(
  request: V0IdeationGenerateRequest,
  existingChatId?: string,
): Promise<IdeationAgentResponse> {
  const client = getV0Client();
  const systemPrompt = buildV0SystemPrompt(request);
  const message = formatUserMessage(request);
  const useVercelCreds = Boolean(getVercelApiToken());

  let chatId = existingChatId;

  if (chatId) {
    const sendResult = await client.messages.send({
      chatId,
      message,
    });
    if (sendResult.error) {
      throw new Error(sendResult.error.message);
    }
  } else {
    const createResult = await client.chats.create({
      message,
      systemPrompt,
      privacy: "private",
      ...(useVercelCreds ? { credentialAccess: { vercel: true } } : {}),
    });
    if (createResult.error) {
      throw new Error(createResult.error.message);
    }
    chatId = createResult.data?.chat.id;
    if (!chatId) {
      throw new Error("v0 did not return a chat id.");
    }
  }

  const listResult = await client.messages.list({ chatId, limit: 30 });
  if (listResult.error) {
    throw new Error(listResult.error.message);
  }
  const messageRows = listResult.data?.messages ?? [];
  const assistantReply = extractAssistantReply(messageRows);

  const codeBundle = await fetchChatFiles(chatId).catch(() => ({
    format: "html" as const,
    entry: "index.html",
    files: {},
  }));

  const files = codeBundle.files
    ? Object.entries(codeBundle.files).map(([path, content]) => ({
        path,
        content,
        encoding: "utf8" as const,
      }))
    : [];
  const htmlFromFiles = v0FilesToHtmlPreview(files);

  const preview = await pollV0Preview(chatId);
  const wired = request.mode === "wire_keys" || request.isApiConnected;
  const basePrompt = request.originalPrompt ?? request.prompt;
  const recommendedApiIds = recommendApisFromText(basePrompt);

  let htmlPreview = htmlFromFiles;
  if (!htmlPreview.trim()) {
    htmlPreview = ensurePrototypeHtml("", {
      fallbackPrompt: basePrompt,
      envVars: request.envVars,
      wired,
    });
  }
  htmlPreview = injectEnvScript(htmlPreview, request.envVars ?? {});

  return {
    assistantReply,
    htmlPreview,
    recommendedApiIds: wired ? [] : recommendedApiIds,
    generationSource: "v0",
    v0ChatId: chatId,
    v0PreviewProxyPath: preview ? getV0PreviewProxyPath(chatId) : undefined,
    generationWarning: preview
      ? undefined
      : "v0 preview is still starting — showing scaffolded code. Click Refresh in a few seconds.",
    codeBundle,
  };
}

export async function proxyV0PreviewRequest(request: Request, chatId: string, path: string[]): Promise<Response> {
  const preview = getCachedV0Preview(chatId);
  const fallbackUrl = new URL(`/api/v0/preview/${encodeURIComponent(chatId)}/loading`, request.url);

  if (!preview) {
    return Response.redirect(fallbackUrl.toString(), 302);
  }

  return fetchPreview({
    request,
    preview,
    fallbackUrl,
    path,
  });
}

export const v0PlatformStatusServer = createServerFn({ method: "GET" }).handler(
  async (): Promise<V0PlatformStatus> => {
    const v0Configured = isV0PlatformConfigured();
    const vercelTokenConfigured = Boolean(getVercelApiToken());
    return {
      v0Configured,
      vercelTokenConfigured,
      message: v0Configured
        ? "v0 Platform API is connected."
        : "Add V0_API_KEY to .env.local to enable v0 code generation.",
    };
  },
);

export const v0IdeationGenerateServer = createServerFn({ method: "POST" }).handler(
  async (ctx): Promise<IdeationAgentResponse> => {
    if (!isV0PlatformConfigured()) {
      throw new Error("V0_API_KEY is not configured.");
    }
    const data = extractData(ctx);
    const request: V0IdeationGenerateRequest = {
      prompt: String(data.prompt ?? "").trim(),
      history: (data.history as V0IdeationGenerateRequest["history"]) ?? [],
      envVars: (data.envVars as Record<string, string>) ?? {},
      activeEnvKeys: (data.activeEnvKeys as string[]) ?? [],
      mode: (data.mode as V0IdeationGenerateRequest["mode"]) ?? "chat",
      originalPrompt: String(data.originalPrompt ?? "").trim() || undefined,
      isApiConnected: Boolean(data.isApiConnected),
      connectedApiIds: (data.connectedApiIds as string[]) ?? [],
    };
    if (!request.prompt) throw new Error("Prompt is required.");
    return await runV0Ideation(request);
  },
);

export const v0IdeationModifyServer = createServerFn({ method: "POST" }).handler(
  async (ctx): Promise<IdeationAgentResponse> => {
    if (!isV0PlatformConfigured()) {
      throw new Error("V0_API_KEY is not configured.");
    }
    const data = extractData(ctx);
    const chatId = String(data.chatId ?? "").trim();
    if (!chatId) throw new Error("chatId is required for modifications.");

    const request: V0IdeationModifyRequest = {
      chatId,
      prompt: String(data.prompt ?? "").trim(),
      history: (data.history as V0IdeationModifyRequest["history"]) ?? [],
      envVars: (data.envVars as Record<string, string>) ?? {},
      activeEnvKeys: (data.activeEnvKeys as string[]) ?? [],
      mode: (data.mode as V0IdeationModifyRequest["mode"]) ?? "chat",
      originalPrompt: String(data.originalPrompt ?? "").trim() || undefined,
      isApiConnected: Boolean(data.isApiConnected),
      connectedApiIds: (data.connectedApiIds as string[]) ?? [],
    };
    if (!request.prompt) throw new Error("Prompt is required.");

    return await runV0Ideation(request, chatId);
  },
);

export async function handleV0GenerateHttp(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as V0IdeationGenerateRequest;
    if (!isV0PlatformConfigured()) {
      return Response.json({ error: "V0_API_KEY is not configured." }, { status: 503 });
    }
    if (!body.prompt?.trim()) {
      return Response.json({ error: "prompt is required" }, { status: 400 });
    }
    const result = await runV0Ideation(body);
    return Response.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "v0 generate failed";
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function handleV0ModifyHttp(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as V0IdeationModifyRequest;
    if (!isV0PlatformConfigured()) {
      return Response.json({ error: "V0_API_KEY is not configured." }, { status: 503 });
    }
    if (!body.chatId?.trim() || !body.prompt?.trim()) {
      return Response.json({ error: "chatId and prompt are required" }, { status: 400 });
    }
    const result = await runV0Ideation(body, body.chatId);
    return Response.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "v0 modify failed";
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function handleV0StatusHttp(): Promise<Response> {
  const v0Configured = isV0PlatformConfigured();
  const vercelTokenConfigured = Boolean(getVercelApiToken());
  return Response.json({
    v0Configured,
    vercelTokenConfigured,
    message: v0Configured
      ? "v0 Platform API is connected."
      : "Add V0_API_KEY to .env.local to enable v0 code generation.",
  } satisfies V0PlatformStatus);
}
