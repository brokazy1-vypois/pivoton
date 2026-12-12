<<<<<<< HEAD
import { createPeerCallRoomServer, probeDailyRoomConfigServer } from "@/lib/daily.server";
import { DAILY_CONFIG_DEV_HINT, DAILY_CONFIG_ERROR } from "@/lib/daily-config";

const DAILY_API_BASE = "https://api.daily.co/v1";

/** Client-visible key — prefer server-side DAILY_API_KEY; this is a dev/fallback only. */
function readClientDailyApiKey(): string {
  return (
    import.meta.env.VITE_DAILY_API_KEY?.trim() ||
    import.meta.env.NEXT_PUBLIC_DAILY_API_KEY?.trim() ||
=======
import { createPeerCallRoomServer } from "@/lib/daily.server";

const DAILY_API_BASE = "https://api.daily.co/v1";

function readDailyApiKey(): string {
  const meta = import.meta.env as Record<string, string | undefined>;
  return (
    meta.VITE_DAILY_API_KEY?.trim() ||
    meta.DAILY_API_KEY?.trim() ||
    meta.NEXT_PUBLIC_DAILY_API_KEY?.trim() ||
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
    ""
  );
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
<<<<<<< HEAD
  const url =
    import.meta.env.VITE_DAILY_ROOM_URL?.trim() ||
    import.meta.env.NEXT_PUBLIC_DAILY_ROOM_URL?.trim() ||
    "";
  return url || null;
}

export function isDailyConfiguredOnClient(): boolean {
  return Boolean(getPersistentRoomUrl() || readClientDailyApiKey());
}

/** Call before opening a video UI to fail fast with a clear message. */
export async function assertDailyRoomCanBeCreated(): Promise<void> {
  if (getPersistentRoomUrl()) return;

  if (readClientDailyApiKey()) return;

  try {
    const probe = await probeDailyRoomConfigServer();
    if (probe.configured) return;
  } catch (probeErr) {
    if (import.meta.env.DEV) {
      console.warn(
        "[Pivoton Daily] Server config probe failed — will still attempt room creation:",
        probeErr,
      );
      return;
    }
  }

  if (import.meta.env.DEV) {
    console.error(DAILY_CONFIG_DEV_HINT);
  }

  throw new Error(DAILY_CONFIG_ERROR);
}

=======
  const meta = import.meta.env as Record<string, string | undefined>;
  const url = meta.VITE_DAILY_ROOM_URL?.trim() || meta.NEXT_PUBLIC_DAILY_ROOM_URL?.trim();
  return url || null;
}

>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
async function createDailyRoomClient(displayName: string, videoEnabled = true): Promise<string> {
  const persistent = getPersistentRoomUrl();
  if (persistent) return persistent;

<<<<<<< HEAD
  const apiKey = readClientDailyApiKey();
  if (!apiKey) {
    if (import.meta.env.DEV) {
      console.error(DAILY_CONFIG_DEV_HINT);
    }
    throw new Error(DAILY_CONFIG_ERROR);
=======
  const apiKey = readDailyApiKey();
  if (!apiKey) {
    throw new Error(
      "Daily.co API key is not configured. Set VITE_DAILY_API_KEY or DAILY_API_KEY in .env.local",
    );
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
  }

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
        enable_chat: false,
        enable_screenshare: videoEnabled,
        start_video_off: !videoEnabled,
        start_audio_off: false,
        max_participants: 2,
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

export async function createDailyRoom(displayName: string): Promise<string> {
  return createPeerCallRoom({ displayName, videoEnabled: true });
}

export async function createPeerCallRoom(input: {
  displayName: string;
  videoEnabled: boolean;
}): Promise<string> {
  const persistent = getPersistentRoomUrl();
  if (persistent) return persistent;

<<<<<<< HEAD
  await assertDailyRoomCanBeCreated();

=======
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
  try {
    const result = await createPeerCallRoomServer({
      data: {
        displayName: input.displayName,
        videoEnabled: input.videoEnabled,
      },
    });
    if (result?.url) return result.url;
<<<<<<< HEAD
  } catch (serverErr) {
    if (import.meta.env.DEV) {
      console.error("[Pivoton Daily] Server room creation failed:", serverErr);
    }

    const message =
      serverErr instanceof Error ? serverErr.message : "Server could not create Daily room";

    if (!readClientDailyApiKey()) {
      throw new Error(message.includes("not configured") ? DAILY_CONFIG_ERROR : message);
    }
=======
  } catch {
    // Fall back to direct client-side room creation below.
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
  }

  return createDailyRoomClient(input.displayName, input.videoEnabled);
}
