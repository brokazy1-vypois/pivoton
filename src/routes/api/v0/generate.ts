import { createFileRoute } from "@tanstack/react-router";
import { handleV0GenerateHttp } from "@/lib/v0-ideation.server";

export const Route = createFileRoute("/api/v0/generate")({
  server: {
    handlers: {
      POST: async ({ request }) => handleV0GenerateHttp(request),
    },
  },
});
