import { useEffect, useMemo, useState } from "react";
import { matchHopeThreadAdForPost } from "@/lib/hope-thread-ad-match";
import type { HopeThreadAdMatch } from "@/types/hope-thread-ad";
import type { HopePost } from "@/types/hope-post";
import type { ErpInventoryItem } from "@/types/erp";

interface UseHopeThreadAdOptions {
  enabled?: boolean;
  /** Simulated network latency for skeleton UX */
  minDelayMs?: number;
}

export function useHopeThreadAd(
  post: Pick<HopePost, "id" | "content" | "marketplace_link" | "marketplace_links">,
  catalog: ErpInventoryItem[],
  options: UseHopeThreadAdOptions = {},
) {
  const { enabled = true, minDelayMs = 320 } = options;
  const [loading, setLoading] = useState(enabled);
  const [match, setMatch] = useState<HopeThreadAdMatch | null>(null);
  const catalogKey = useMemo(
    () => catalog.map((item) => `${item.pivoton_sku}:${item.unit_price}`).join("|"),
    [catalog],
  );

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      setMatch(null);
      return;
    }

    setLoading(true);
    let cancelled = false;

    const delay = minDelayMs + Math.floor(Math.random() * 180);
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      setMatch(matchHopeThreadAdForPost(post, catalog));
      setLoading(false);
    }, delay);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    enabled,
    post.id,
    post.content,
    post.marketplace_link,
    post.marketplace_links,
    catalog,
    catalogKey,
    minDelayMs,
  ]);

  return { loading, match };
}
