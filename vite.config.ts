// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  vite: {
<<<<<<< HEAD
    envPrefix: [
      "VITE_",
      "NEXT_PUBLIC_",
      "DAILY_",
      "TWELVE_DATA_",
      "GEMINI_",
      "ALPACA_",
      "GOOGLE_OAUTH_",
    ],
=======
    envPrefix: ["VITE_", "NEXT_PUBLIC_", "TWELVE_DATA_", "GEMINI_", "ALPACA_", "GOOGLE_OAUTH_"],
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
