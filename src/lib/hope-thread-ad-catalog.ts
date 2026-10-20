import type { HopeThreadSponsorCampaign } from "@/types/hope-thread-ad";

/** B2B sponsor campaigns — keyword targeting + rich media slots. */
export const HOPE_THREAD_SPONSOR_CAMPAIGNS: HopeThreadSponsorCampaign[] = [
  {
    id: "freshmart-groceries",
    sponsorName: "FreshMart B2B",
    badgeLabel: "Sponsor for Your Hope",
    headline: "Groceries that match your hope",
    body: "Stock up on essentials with member pricing and same-day pickup near you.",
    keywords: ["food", "groceries", "grocery", "eat", "meal", "cook", "kitchen", "oil", "rice"],
    media: {
      type: "image",
      aspectRatio: "banner",
      src: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80",
    },
    deepLink: { kind: "marketplace", sku: "PIV-COOK-OIL-1L" },
    discountMinPercent: 8,
    discountMaxPercent: 18,
    spinPrizes: ["$2 off", "5% boost", "Free delivery", "10% voucher", "$0.25 fund", "15% off"],
  },
  {
    id: "paws-nutrition",
    sponsorName: "Paws Nutrition Co.",
    badgeLabel: "Hope Booster Ad",
    headline: "Fuel the hope — premium pet nutrition",
    body: "Dog food bundles aligned with your goal. Claim a hope discount before checkout.",
    keywords: ["dog", "pet", "puppy", "kibble", "dog food", "cat", "animal"],
    media: {
      type: "gif",
      aspectRatio: "square",
      src: "https://media.giphy.com/media/3o7abKhOpu0NwenH3O/giphy.gif",
    },
    deepLink: { kind: "marketplace", sku: "PIV-DOG-FOOD-5KG" },
    discountMinPercent: 10,
    discountMaxPercent: 20,
    spinPrizes: ["Free treat pack", "12% off", "$1 fund", "5% boost", "20% voucher"],
  },
  {
    id: "driveforward-auto",
    sponsorName: "DriveForward Motors",
    badgeLabel: "Sponsor for Your Hope",
    headline: "Move your hope forward",
    body: "Pre-approved micro-leases and maintenance plans for your next vehicle goal.",
    keywords: ["car", "auto", "vehicle", "drive", "commute", "transport", "gas", "fuel"],
    media: {
      type: "video",
      aspectRatio: "banner",
      src: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
      posterUrl: "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=800&q=80",
    },
    deepLink: {
      kind: "external",
      url: "https://example.com/driveforward/hope-partner",
      label: "Explore partner offer",
    },
    discountMinPercent: 5,
    discountMaxPercent: 12,
    spinPrizes: ["$5 service credit", "7% APR cut", "Free detail", "8% voucher"],
  },
  {
    id: "goal-widget-optin",
    sponsorName: "Pivoton Partners",
    badgeLabel: "Hope Booster Ad",
    headline: "Opt in to boosted goal funding",
    body: "Connect your hope to sponsor micro-grants with one tap inside the widget.",
    keywords: ["hope", "goal", "fund", "save", "budget", "plan", "track"],
    media: {
      type: "widget",
      aspectRatio: "banner",
      widgetUrl: "https://example.com/embed/hope-opt-in",
      widgetTitle: "Hope funding opt-in",
    },
    deepLink: { kind: "marketplace", sku: "PIV-GIFT-25" },
    discountMinPercent: 5,
    discountMaxPercent: 15,
    spinPrizes: ["+$0.10 fund", "5% voucher", "Partner match", "Spin again"],
  },
];

export function getHopeThreadCampaignById(id: string): HopeThreadSponsorCampaign | undefined {
  return HOPE_THREAD_SPONSOR_CAMPAIGNS.find((c) => c.id === id);
}
