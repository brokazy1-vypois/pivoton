/** Relative lock age for Auto Shop hope goal locks. */
export function formatHopeLockRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diff) || diff < 0) return "Locked recently";

  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Locked just now";
  if (mins < 60) return `Locked ${mins}m ago`;

  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Locked ${hrs}h ago`;

  const days = Math.floor(hrs / 24);
  if (days < 14) return `Locked ${days}d ago`;

  return `Locked on ${formatHopeLockAbsolute(iso)}`;
}

export function formatHopeLockAbsolute(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Unknown date";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
