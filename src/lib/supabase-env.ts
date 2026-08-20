/**
 * Supabase public credentials.
 * Prefer NEXT_PUBLIC_* (Vercel / Next-style) with VITE_* fallback for local dev.
 */
function readEnv(name: string, viteName: string): string {
  const meta = import.meta.env as Record<string, string | undefined>;

  const fromMeta = meta[name]?.trim() || meta[viteName]?.trim();
  if (fromMeta) return fromMeta;

  if (typeof process !== "undefined" && process.env) {
    return process.env[name]?.trim() || process.env[viteName]?.trim() || "";
  }

  return "";
}

export function getSupabaseUrl(): string {
  return readEnv("NEXT_PUBLIC_SUPABASE_URL", "VITE_SUPABASE_URL");
}

export function getSupabaseAnonKey(): string {
  return readEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "VITE_SUPABASE_ANON_KEY");
}

export function isSupabaseEnvConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseAnonKey());
}
