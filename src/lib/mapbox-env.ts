<<<<<<< HEAD
/**
 * Mapbox public access token for Contact Search / mapbox-gl.
 * Vite only inlines *static* import.meta.env.* reads — do not use dynamic meta[key].
 */
function fromVite(): string {
  return (
    import.meta.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN?.trim() ||
    import.meta.env.VITE_MAPBOX_ACCESS_TOKEN?.trim() ||
    ""
  );
}

function fromProcess(): string {
  if (typeof process === "undefined" || !process.env) return "";
  return (
    process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN?.trim() ||
    process.env.VITE_MAPBOX_ACCESS_TOKEN?.trim() ||
    ""
  );
}

export function getMapboxAccessToken(): string {
  return fromVite() || fromProcess();
=======
/** Mapbox public access token — set NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN in .env.local */
function readEnv(name: string, viteName: string): string {
  const meta = import.meta.env as Record<string, string | undefined>;
  const fromMeta = meta[name]?.trim() || meta[viteName]?.trim();
  if (fromMeta) return fromMeta;

  if (typeof process !== "undefined" && process.env) {
    return process.env[name]?.trim() || process.env[viteName]?.trim() || "";
  }

  return "";
}

export function getMapboxAccessToken(): string {
  return readEnv("NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN", "VITE_MAPBOX_ACCESS_TOKEN");
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
}

export function isMapboxConfigured(): boolean {
  return Boolean(getMapboxAccessToken());
}
