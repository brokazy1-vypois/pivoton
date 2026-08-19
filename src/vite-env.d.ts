/// <reference types="vite/client" />

interface ImportMetaEnv {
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
