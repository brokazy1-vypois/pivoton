export type HopeThreadAdMediaType = "image" | "gif" | "video" | "widget";

export type HopeThreadAdDeepLink =
  | { kind: "marketplace"; sku: string }
  | { kind: "external"; url: string; label?: string };

export interface HopeThreadAdMedia {
  type: HopeThreadAdMediaType;
  /** Image, GIF, or video source URL */
  src?: string;
  /** Optional poster for video */
  posterUrl?: string | null;
  /** Aspect ratio hint for layout */
  aspectRatio?: "square" | "banner";
  /** Embedded mini-app / opt-in widget (sandboxed iframe) */
  widgetUrl?: string | null;
  widgetTitle?: string | null;
}

export interface HopeThreadSponsorCampaign {
  id: string;
  sponsorName: string;
  badgeLabel: "Sponsor for Your Hope" | "Hope Booster Ad";
  headline: string;
  body: string;
  keywords: string[];
  media: HopeThreadAdMedia;
  deepLink: HopeThreadAdDeepLink;
  discountMinPercent: number;
  discountMaxPercent: number;
  spinPrizes: string[];
}

export interface HopeThreadAdMatch {
  campaign: HopeThreadSponsorCampaign;
  matchedTerms: string[];
  /** When matched via ERP catalog */
  productSku?: string | null;
  productTitle?: string | null;
  productPrice?: number | null;
  productImageUrl?: string | null;
}

export interface HopeThreadAdVoucher {
  postId: string;
  campaignId: string;
  percentOff: number;
  claimedAt: string;
}
