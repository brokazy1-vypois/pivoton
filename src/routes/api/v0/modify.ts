import { createFileRoute } from "@tanstack/react-router";
import { handleV0ModifyHttp } from "@/lib/v0-ideation.server";

export const Route = createFileRoute("/api/v0/modify")({
  server: {
    handlers: {
      POST: async ({ request }) => handleV0ModifyHttp(request),
    },
  },
});
