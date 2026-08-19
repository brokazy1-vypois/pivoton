const DAILY_API_BASE = "https://api.daily.co/v1";

function getDailyApiKey(): string {
  const key = import.meta.env.VITE_DAILY_API_KEY;
  if (!key) throw new Error("VITE_DAILY_API_KEY is not configured");
  return key;
}

function slugifyRoomName(name: string): string {
  return `pivoton-${name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 36)}-${Date.now().toString(36)}`;
}

/** Optional persistent demo room — set VITE_DAILY_ROOM_URL in .env.local to skip API creation */
export function getPersistentRoomUrl(): string | null {
  const url = import.meta.env.VITE_DAILY_ROOM_URL;
  return url?.trim() || null;
}

export async function createDailyRoom(displayName: string): Promise<string> {
  const persistent = getPersistentRoomUrl();
  if (persistent) return persistent;

  const apiKey = getDailyApiKey();
  const name = slugifyRoomName(displayName);

  const response = await fetch(`${DAILY_API_BASE}/rooms`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      name,
      properties: {
        exp: Math.floor(Date.now() / 1000) + 7200,
        enable_chat: true,
        enable_screenshare: true,
        start_video_off: true,
        start_audio_off: true,
        max_participants: 10,
        enable_knocking: false,
        enable_prejoin_ui: false,
      },
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to create Daily room: ${error}`);
  }

  const data = (await response.json()) as { url: string };
  return data.url;
}
