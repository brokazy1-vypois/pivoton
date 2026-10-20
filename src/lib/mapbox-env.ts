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
}

export function isMapboxConfigured(): boolean {
  return Boolean(getMapboxAccessToken());
}
