/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly NEXT_PUBLIC_SUPABASE_URL?: string;
  readonly NEXT_PUBLIC_SUPABASE_ANON_KEY?: string;
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly NEXT_PUBLIC_SUPABASE_POST_ATTACHMENTS_BUCKET?: string;
  readonly VITE_SUPABASE_POST_ATTACHMENTS_BUCKET?: string;
  readonly NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET?: string;
  readonly VITE_SUPABASE_STORAGE_BUCKET?: string;
  readonly NEXT_PUBLIC_ALPACA_OAUTH_CLIENT_ID?: string;
  readonly NEXT_PUBLIC_ALPACA_REDIRECT_URI?: string;
  readonly NEXT_PUBLIC_GROWTHBOOK_API_HOST?: string;
  readonly NEXT_PUBLIC_GROWTHBOOK_CLIENT_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export {};
