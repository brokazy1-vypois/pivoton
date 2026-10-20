import { createFileRoute } from "@tanstack/react-router";
import { handleV0StatusHttp } from "@/lib/v0-ideation.server";

export const Route = createFileRoute("/api/v0/status")({
  server: {
    handlers: {
      GET: async () => handleV0StatusHttp(),
    },
  },
});
