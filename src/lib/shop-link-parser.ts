/** Parse marketplace product references embedded in hope feed post text. */

const SHOP_PATH_PATTERN = /(?:https?:\/\/[^\s/]+)?\/shop[^\s]*/gi;
const SKU_QUERY_PATTERN = /[?&](?:sku|product)=([^&\s#]+)/i;

export function extractShopProductSkus(content: string): string[] {
  const skus = new Set<string>();
  const matches = content.match(SHOP_PATH_PATTERN) ?? [];

  for (const raw of matches) {
    const skuMatch = raw.match(SKU_QUERY_PATTERN);
    if (skuMatch?.[1]) {
      skus.add(decodeURIComponent(skuMatch[1]).trim());
    }
  }

  return [...skus];
}

export function stripShopUrlsFromContent(content: string): string {
  return content
    .replace(SHOP_PATH_PATTERN, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function buildShopProductUrl(sku: string, origin = ""): string {
  const base = origin || (typeof window !== "undefined" ? window.location.origin : "");
  return `${base}/shop?tab=shopping&sku=${encodeURIComponent(sku)}`;
}

<<<<<<< HEAD
export function normalizeShopProductSku(raw: string | null | undefined): string | null {
  const sku = raw?.trim();
  return sku ? sku : null;
}

/** TanStack Router search params for opening a product on the shop tab. */
export function shopProductDetailSearch(sku: string) {
  const normalized = normalizeShopProductSku(sku);
  if (!normalized) return null;
  return { tab: "shopping" as const, sku: normalized };
}

export type ShopProductHopeFeedReturnSearch = {
  tab: "shopping";
  sku: string;
  returnTo: "feed";
  hope_post_id?: string;
  scrollY?: string;
};

/** Shop deep link when leaving Hope Feed (View fallback / Buy) — encodes return context. */
export function shopProductSearchFromHopeFeed(
  sku: string,
  ctx?: { hopePostId?: string },
): ShopProductHopeFeedReturnSearch | null {
  const base = shopProductDetailSearch(sku);
  if (!base) return null;

  const scrollY =
    typeof window !== "undefined" ? String(Math.round(window.scrollY)) : undefined;

  return {
    ...base,
    returnTo: "feed",
    ...(ctx?.hopePostId?.trim() ? { hope_post_id: ctx.hopePostId.trim() } : {}),
    ...(scrollY ? { scrollY } : {}),
  };
}

=======
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
export function extractMarketplaceLink(content: string): string | null {
  const links = extractMarketplaceLinks(content);
  return links[0] ?? null;
}

export function extractMarketplaceLinks(content: string): string[] {
  const matches = content.match(SHOP_PATH_PATTERN) ?? [];
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  const links: string[] = [];
  const seen = new Set<string>();

  for (const raw of matches) {
    const trimmed = raw.trim();
    const normalized = trimmed.startsWith("http")
      ? trimmed
      : `${origin}${trimmed.startsWith("/") ? trimmed : `/${trimmed}`}`;

    if (!seen.has(normalized)) {
      seen.add(normalized);
      links.push(normalized);
    }
  }

  return links;
}
