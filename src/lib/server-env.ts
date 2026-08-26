/** Resolve server-side secrets from Vite/Nitro env (NEXT_PUBLIC_, VITE_, or bare keys). */
export function getServerEnv(key: string, ...fallbackKeys: string[]): string {
  const keys = [key, ...fallbackKeys];
  const meta = import.meta.env as Record<string, string | undefined>;

  for (const name of keys) {
    const fromMeta = meta[name]?.trim();
    if (fromMeta) return fromMeta;
  }

  if (typeof process !== "undefined" && process.env) {
    for (const name of keys) {
      const fromProcess = process.env[name]?.trim();
      if (fromProcess) return fromProcess;
    }
  }

  return "";
}

export function getTwelveDataApiKey(): string {
  return getServerEnv("TWELVE_DATA_API_KEY");
}

export function getGeminiApiKey(): string {
  return getServerEnv("GEMINI_API_KEY", "VITE_GEMINI_API_KEY");
}

export function getAlpacaApiKeyId(): string {
  return getServerEnv("ALPACA_API_KEY_ID");
}

export function getAlpacaApiSecretKey(): string {
  return getServerEnv("ALPACA_API_SECRET_KEY");
}

export function getAlpacaBaseUrl(): string {
  return (
    getServerEnv("ALPACA_PAPER_BASE_URL", "ALPACA_BASE_URL") ||
    "https://paper-api.alpaca.markets"
  );
}

export function getAlpacaDataUrl(): string {
  return getServerEnv("ALPACA_DATA_URL") || "https://data.alpaca.markets";
}

export function getAlpacaOAuthClientId(): string {
  return getServerEnv("NEXT_PUBLIC_ALPACA_OAUTH_CLIENT_ID", "ALPACA_OAUTH_CLIENT_ID");
}

export function getAlpacaOAuthClientSecret(): string {
  return getServerEnv("ALPACA_OAUTH_CLIENT_SECRET");
}

export function getAlpacaOAuthRedirectUri(): string {
  return (
    getServerEnv("NEXT_PUBLIC_ALPACA_REDIRECT_URI", "ALPACA_REDIRECT_URI") ||
    "http://localhost:8080/api/auth/alpaca/callback"
  );
}

export function isAlpacaConfigured(): boolean {
  return Boolean(getAlpacaApiKeyId() && getAlpacaApiSecretKey());
}

export function isAlpacaOAuthConfigured(): boolean {
  return Boolean(getAlpacaOAuthClientId() && getAlpacaOAuthClientSecret());
}

export function getGoogleOAuthClientId(): string {
  return getServerEnv("NEXT_PUBLIC_GOOGLE_OAUTH_CLIENT_ID", "GOOGLE_OAUTH_CLIENT_ID");
}

export function getGoogleOAuthClientSecret(): string {
  return getServerEnv("GOOGLE_OAUTH_CLIENT_SECRET");
}

export function getGoogleOAuthRedirectUri(): string {
  return (
    getServerEnv("NEXT_PUBLIC_GOOGLE_OAUTH_REDIRECT_URI", "GOOGLE_OAUTH_REDIRECT_URI") ||
    "http://localhost:8080/api/auth/google/callback"
  );
}

export function isGoogleCalendarOAuthConfigured(): boolean {
  return Boolean(getGoogleOAuthClientId() && getGoogleOAuthClientSecret());
}
