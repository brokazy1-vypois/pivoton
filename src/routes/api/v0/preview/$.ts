import { createFileRoute } from "@tanstack/react-router";
import { proxyV0PreviewRequest } from "@/lib/v0-ideation.server";

export const Route = createFileRoute("/api/v0/preview/$")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const splat = params._splat ?? "";
        const segments = splat.split("/").filter(Boolean);
        const chatId = decodeURIComponent(segments[0] ?? "");
        if (!chatId) {
          return new Response("Missing chat id", { status: 400 });
        }
        if (segments[1] === "loading") {
          return new Response(
            `<!DOCTYPE html><html><head><meta charset="utf-8"/><meta http-equiv="refresh" content="2"/></head><body style="margin:0;background:#0f172a;color:#94a3b8;font-family:system-ui;display:grid;place-items:center;height:100vh"><p>Generating v0 preview…</p></body></html>`,
            { headers: { "content-type": "text/html; charset=utf-8" } },
          );
        }
        const path = segments.slice(1);
        return proxyV0PreviewRequest(request, chatId, path);
      },
      POST: async ({ request, params }) => {
        const splat = params._splat ?? "";
        const segments = splat.split("/").filter(Boolean);
        const chatId = decodeURIComponent(segments[0] ?? "");
        if (!chatId) {
          return new Response("Missing chat id", { status: 400 });
        }
        const path = segments.slice(1);
        return proxyV0PreviewRequest(request, chatId, path);
      },
    },
  },
});
