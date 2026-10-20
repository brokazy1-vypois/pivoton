import { useMemo, useState } from "react";
import { SponsorAdGlassShell } from "@/components/hope-feed/SponsorAdGlassShell";
import { DynamicSponsorBannerPeek } from "@/components/hope-feed/DynamicSponsorBannerPeek";
import { HopeSponsorAdCommentsProvider } from "@/components/hope-feed/HopeSponsorAdCommentsSection";
import { HopeThreadSponsorAd } from "@/components/hope-feed/HopeThreadSponsorAd";
import { HopeThreadSponsorAdSkeleton } from "@/components/hope-feed/HopeThreadSponsorAdSkeleton";
import { useHopeThreadAd } from "@/hooks/useHopeThreadAd";
import { listHopeThreadAdMatchesForPost } from "@/lib/hope-thread-ad-match";
import { cn } from "@/lib/utils";
import type { HopePost } from "@/types/hope-post";
import type { ErpInventoryItem } from "@/types/erp";

interface HopeSponsorAdFrameProps {
  post: Pick<HopePost, "id" | "content" | "marketplace_link" | "marketplace_links">;
  catalog: ErpInventoryItem[];
  enabled?: boolean;
  onLayoutChange?: () => void;
  className?: string;
}

/**
 * Right-aligned standalone sponsor frame (2/3 post width) below hope post comments,
 * right-aligned below the hope post comment section.
 */
export function HopeSponsorAdFrame({
  post,
  catalog,
  enabled = true,
  onLayoutChange,
  className,
}: HopeSponsorAdFrameProps) {
  const { loading, match } = useHopeThreadAd(post, catalog, { enabled });
  const matches = useMemo(
    () => (match ? listHopeThreadAdMatchesForPost(post, catalog) : []),
    [match, post, catalog],
  );
  const [creativeIndex, setCreativeIndex] = useState(0);

  const activeMatch = matches[creativeIndex % Math.max(1, matches.length)] ?? match;

  if (!enabled) return null;

  if (loading) {
    return (
      <div className={cn("relative mt-2 flex w-full justify-end", className)}>
        <HopeThreadSponsorAdSkeleton className="ml-auto w-2/3 border-l-0 pl-0" />
      </div>
    );
  }

  if (!activeMatch) return null;

  return (
    <DynamicSponsorBannerPeek
      className={className}
      creativeCount={matches.length}
      onCreativeIndexChange={setCreativeIndex}
      onLayoutChange={onLayoutChange}
    >
      <div className="flex w-full justify-end" aria-label="Sponsored hope banner">
        <div className="relative ml-auto w-2/3 min-w-0 max-w-full">
          <SponsorAdGlassShell>
            <HopeSponsorAdCommentsProvider
              postId={post.id}
              campaignId={activeMatch.campaign.id}
              onLayoutChange={onLayoutChange}
            >
              <HopeThreadSponsorAd
                postId={post.id}
                match={activeMatch}
                onEngagement={() => {
                  requestAnimationFrame(() => onLayoutChange?.());
                }}
              />
            </HopeSponsorAdCommentsProvider>
          </SponsorAdGlassShell>
        </div>
      </div>
    </DynamicSponsorBannerPeek>
  );
}
