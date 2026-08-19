/** Resolve server-side secrets from Vite-injected env or Nitro process.env. */
export function getServerEnv(key: string, viteKey?: string): string {
  const viteName = viteKey ?? `VITE_${key}`;
  const fromMeta =
    (import.meta.env as Record<string, string | undefined>)[viteName]?.trim() ||
    (import.meta.env as Record<string, string | undefined>)[key]?.trim();

  if (fromMeta) return fromMeta;

  if (typeof process !== "undefined" && process.env) {
    return process.env[viteName]?.trim() || process.env[key]?.trim() || "";
  }

  return "";
}

export function getTwelveDataApiKey(): string {
  return getServerEnv("TWELVE_DATA_API_KEY");
}

export function getGeminiApiKey(): string {
  return getServerEnv("GEMINI_API_KEY", "VITE_GEMINI_API_KEY");
}
