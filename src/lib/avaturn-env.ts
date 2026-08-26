/** Avaturn iframe host — set NEXT_PUBLIC_AVATURN_URL in .env.local */
function readEnv(name: string, viteName: string): string {
  const meta = import.meta.env as Record<string, string | undefined>;
  const fromMeta = meta[name]?.trim() || meta[viteName]?.trim();
  if (fromMeta) return fromMeta;

  if (typeof process !== "undefined" && process.env) {
    return process.env[name]?.trim() || process.env[viteName]?.trim() || "";
  }

  return "";
}

const DEFAULT_AVATURN_URL = "https://pivoton.avaturn.dev";

export function getAvaturnUrl(): string {
  return readEnv("NEXT_PUBLIC_AVATURN_URL", "VITE_AVATURN_URL") || DEFAULT_AVATURN_URL;
}

export function isAvaturnConfigured(): boolean {
  return Boolean(getAvaturnUrl());
}

export interface AvaturnExportMessage {
  source?: string;
  action?: string;
  url?: string;
  model?: string;
}

export function parseAvaturnExportUrl(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;
  const payload = data as AvaturnExportMessage;
  if (payload.source !== "avaturn" || payload.action !== "export") return null;
  const url = payload.url ?? payload.model;
  return typeof url === "string" && url.length > 0 ? url : null;
}
