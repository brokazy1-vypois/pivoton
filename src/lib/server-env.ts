/**
 * Resolve server-side secrets from process env and Vite-inlined import.meta.env.
 * Vite only replaces *static* import.meta.env.KEY accesses — not dynamic meta[key].
 */
function fromProcess(name: string): string {
  if (typeof process === "undefined" || !process.env) return "";
  return process.env[name]?.trim() ?? "";
}

/** Static import.meta.env reads so Vite/Nitro can inline values from .env.local at build/dev time. */
function fromVite(name: string): string {
  switch (name) {
    case "VITE_TWELVE_DATA_API_KEY":
      return import.meta.env.VITE_TWELVE_DATA_API_KEY?.trim() ?? "";
    case "TWELVE_DATA_API_KEY":
      return import.meta.env.TWELVE_DATA_API_KEY?.trim() ?? "";
    case "VITE_GEMINI_API_KEY":
      return import.meta.env.VITE_GEMINI_API_KEY?.trim() ?? "";
    case "GEMINI_API_KEY":
      return import.meta.env.GEMINI_API_KEY?.trim() ?? "";
    case "ALPACA_API_KEY_ID":
      return import.meta.env.ALPACA_API_KEY_ID?.trim() ?? "";
    case "ALPACA_API_SECRET_KEY":
      return import.meta.env.ALPACA_API_SECRET_KEY?.trim() ?? "";
    case "ALPACA_PAPER_BASE_URL":
      return import.meta.env.ALPACA_PAPER_BASE_URL?.trim() ?? "";
    case "ALPACA_BASE_URL":
      return import.meta.env.ALPACA_BASE_URL?.trim() ?? "";
    case "ALPACA_DATA_URL":
      return import.meta.env.ALPACA_DATA_URL?.trim() ?? "";
    case "NEXT_PUBLIC_ALPACA_OAUTH_CLIENT_ID":
      return import.meta.env.NEXT_PUBLIC_ALPACA_OAUTH_CLIENT_ID?.trim() ?? "";
    case "ALPACA_OAUTH_CLIENT_ID":
      return import.meta.env.ALPACA_OAUTH_CLIENT_ID?.trim() ?? "";
    case "ALPACA_OAUTH_CLIENT_SECRET":
      return import.meta.env.ALPACA_OAUTH_CLIENT_SECRET?.trim() ?? "";
    case "NEXT_PUBLIC_ALPACA_REDIRECT_URI":
      return import.meta.env.NEXT_PUBLIC_ALPACA_REDIRECT_URI?.trim() ?? "";
    case "ALPACA_REDIRECT_URI":
      return import.meta.env.ALPACA_REDIRECT_URI?.trim() ?? "";
    case "NEXT_PUBLIC_GOOGLE_OAUTH_CLIENT_ID":
      return import.meta.env.NEXT_PUBLIC_GOOGLE_OAUTH_CLIENT_ID?.trim() ?? "";
    case "GOOGLE_OAUTH_CLIENT_ID":
      return import.meta.env.GOOGLE_OAUTH_CLIENT_ID?.trim() ?? "";
    case "GOOGLE_OAUTH_CLIENT_SECRET":
      return import.meta.env.GOOGLE_OAUTH_CLIENT_SECRET?.trim() ?? "";
    case "NEXT_PUBLIC_GOOGLE_OAUTH_REDIRECT_URI":
      return import.meta.env.NEXT_PUBLIC_GOOGLE_OAUTH_REDIRECT_URI?.trim() ?? "";
    case "GOOGLE_OAUTH_REDIRECT_URI":
      return import.meta.env.GOOGLE_OAUTH_REDIRECT_URI?.trim() ?? "";
<<<<<<< HEAD
    case "NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN":
      return import.meta.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN?.trim() ?? "";
    case "VITE_MAPBOX_ACCESS_TOKEN":
      return import.meta.env.VITE_MAPBOX_ACCESS_TOKEN?.trim() ?? "";
    case "V0_API_KEY":
      return import.meta.env.V0_API_KEY?.trim() ?? "";
    case "VERCEL_API_TOKEN":
      return import.meta.env.VERCEL_API_TOKEN?.trim() ?? "";
    case "DAILY_API_KEY":
      return import.meta.env.DAILY_API_KEY?.trim() ?? "";
    case "VITE_DAILY_API_KEY":
      return import.meta.env.VITE_DAILY_API_KEY?.trim() ?? "";
    case "NEXT_PUBLIC_DAILY_API_KEY":
      return import.meta.env.NEXT_PUBLIC_DAILY_API_KEY?.trim() ?? "";
    case "VITE_DAILY_ROOM_URL":
      return import.meta.env.VITE_DAILY_ROOM_URL?.trim() ?? "";
    case "NEXT_PUBLIC_DAILY_ROOM_URL":
      return import.meta.env.NEXT_PUBLIC_DAILY_ROOM_URL?.trim() ?? "";
=======
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
    default:
      return "";
  }
}

<<<<<<< HEAD
export function getDailyApiKey(): string {
  return getServerEnv(
    "DAILY_API_KEY",
    "VITE_DAILY_API_KEY",
    "NEXT_PUBLIC_DAILY_API_KEY",
  );
}

export function getDailyPersistentRoomUrl(): string {
  return getServerEnv("VITE_DAILY_ROOM_URL", "NEXT_PUBLIC_DAILY_ROOM_URL");
}

export function isDailyRoomCreationConfigured(): boolean {
  return Boolean(getDailyPersistentRoomUrl() || getDailyApiKey());
}

=======
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
export function getServerEnv(key: string, ...fallbackKeys: string[]): string {
  for (const name of [key, ...fallbackKeys]) {
    const fromProc = fromProcess(name);
    if (fromProc) return fromProc;
  }

  for (const name of [key, ...fallbackKeys]) {
    const fromMeta = fromVite(name);
    if (fromMeta) return fromMeta;
  }

  return "";
}

export function getTwelveDataApiKey(): string {
  return getServerEnv("TWELVE_DATA_API_KEY", "VITE_TWELVE_DATA_API_KEY");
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
<<<<<<< HEAD

export function getV0ApiKey(): string {
  return getServerEnv("V0_API_KEY");
}

export function getVercelApiToken(): string {
  return getServerEnv("VERCEL_API_TOKEN");
}

export function isV0PlatformConfigured(): boolean {
  return Boolean(getV0ApiKey());
}
=======
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
