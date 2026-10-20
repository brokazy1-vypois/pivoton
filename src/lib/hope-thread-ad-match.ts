import { searchMarketplaceProducts } from "@/lib/product-semantic-search";
import { HOPE_THREAD_SPONSOR_CAMPAIGNS } from "@/lib/hope-thread-ad-catalog";
import type { HopeThreadAdMatch, HopeThreadSponsorCampaign } from "@/types/hope-thread-ad";
import type { HopePost } from "@/types/hope-post";
import type { ErpInventoryItem } from "@/types/erp";

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 1);
}

function scoreCampaign(
  campaign: (typeof HOPE_THREAD_SPONSOR_CAMPAIGNS)[number],
  terms: string[],
): { score: number; matched: string[] } {
  const matched: string[] = [];
  let score = 0;

  for (const keyword of campaign.keywords) {
    const kw = keyword.toLowerCase();
    if (terms.some((t) => t === kw || t.includes(kw) || kw.includes(t))) {
      matched.push(keyword);
      score += kw.includes(" ") ? 18 : 12;
    }
  }

  for (const term of terms) {
    if (campaign.headline.toLowerCase().includes(term)) score += 4;
    if (campaign.body.toLowerCase().includes(term)) score += 2;
  }

  return { score, matched };
}

function buildMatchForCampaign(
  post: Pick<HopePost, "content" | "marketplace_link" | "marketplace_links">,
  catalog: ErpInventoryItem[],
  campaign: HopeThreadSponsorCampaign,
  matchedTerms: string[],
  productMatches: ErpInventoryItem[],
): HopeThreadAdMatch {
  const topProduct = productMatches[0];
  let deepLink = campaign.deepLink;

  if (topProduct) {
    deepLink = { kind: "marketplace", sku: topProduct.pivoton_sku };
  }

  const enriched: HopeThreadAdMatch = {
    campaign: { ...campaign, deepLink },
    matchedTerms,
    productSku: topProduct?.pivoton_sku ?? null,
    productTitle: topProduct?.title ?? null,
    productPrice: topProduct?.unit_price ?? null,
    productImageUrl: topProduct?.image_url ?? null,
  };

  if (
    topProduct?.image_url &&
    enriched.campaign.media.type === "image" &&
    !enriched.campaign.media.src
  ) {
    enriched.campaign = {
      ...enriched.campaign,
      media: { ...enriched.campaign.media, src: topProduct.image_url },
    };
  }

  return enriched;
}

/**
 * Pick the best sponsor thread ad for a hope post using post text + catalog products.
 */
export function matchHopeThreadAdForPost(
  post: Pick<HopePost, "id" | "content" | "marketplace_link" | "marketplace_links">,
  catalog: ErpInventoryItem[],
): HopeThreadAdMatch | null {
  const list = listHopeThreadAdMatchesForPost(post, catalog);
  return list[0] ?? null;
}

/** Ranked sponsor matches for peek-a-boo carousel rotation on the feed. */
export function listHopeThreadAdMatchesForPost(
  post: Pick<HopePost, "id" | "content" | "marketplace_link" | "marketplace_links">,
  catalog: ErpInventoryItem[],
): HopeThreadAdMatch[] {
  const terms = tokenize(post.content);
  if (terms.length === 0 && catalog.length === 0) return [];

  const rankedCampaigns = HOPE_THREAD_SPONSOR_CAMPAIGNS.map((campaign) => {
    const { score, matched } = scoreCampaign(campaign, terms);
    return { campaign, score, matched };
  })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  const productMatches = searchMarketplaceProducts(catalog, post.content, 3);
  const topProduct = productMatches[0];

  let best = rankedCampaigns[0];

  if (!best && topProduct) {
    const fallback = HOPE_THREAD_SPONSOR_CAMPAIGNS[0]!;
    best = { campaign: fallback, score: 1, matched: ["marketplace"] };
  }

  if (!best) return [];

  const matches: HopeThreadAdMatch[] = [];
  const seen = new Set<string>();

  const add = (campaign: HopeThreadSponsorCampaign, matched: string[]) => {
    if (seen.has(campaign.id)) return;
    seen.add(campaign.id);
    matches.push(buildMatchForCampaign(post, catalog, campaign, matched, productMatches));
  };

  add(best.campaign, best.matched);

  for (const entry of rankedCampaigns) {
    if (entry.campaign.id === best.campaign.id) continue;
    add(entry.campaign, entry.matched);
  }

  if (matches.length < 2) {
    for (const campaign of HOPE_THREAD_SPONSOR_CAMPAIGNS) {
      if (matches.length >= 4) break;
      add(campaign, best.matched);
    }
  }

  return matches.slice(0, 5);
}
