import { useCallback, useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ExternalLink,
  Gift,
  Megaphone,
  ShoppingBag,
  Sparkles,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import { SponsorAdCommentHintBar } from "@/components/hope-feed/HopeSponsorAdCommentsSection";
import { HopeThreadSpinWheel } from "@/components/hope-feed/HopeThreadSpinWheel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { formatUsd } from "@/lib/pivoton-erp";
import {
  contributeHopeGoalFund,
  parseSpinPrizeGoalFundCredit,
  randomDiscountPercent,
  readHopeGoalFundBalance,
  readHopeThreadVoucher,
  saveHopeThreadVoucher,
} from "@/lib/hope-thread-ad-storage";
import { cn } from "@/lib/utils";
import type { HopeThreadAdMatch } from "@/types/hope-thread-ad";

interface HopeThreadSponsorAdProps {
  postId: string;
  match: HopeThreadAdMatch;
  onEngagement?: () => void;
  className?: string;
}

function SponsorMedia({
  match,
  edgeToEdge = true,
}: {
  match: HopeThreadAdMatch;
  edgeToEdge?: boolean;
}) {
  const media = match.campaign.media;
  const aspectClass = edgeToEdge
    ? media.aspectRatio === "square"
      ? "aspect-square max-h-56"
      : "aspect-[2/1] max-h-52 sm:max-h-56"
    : media.aspectRatio === "square"
      ? "aspect-square"
      : "aspect-[2/1] max-h-36";

  const src =
    media.src ??
    match.productImageUrl ??
    "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800&q=80";

  const frameClass = edgeToEdge
    ? cn(
        "relative w-full overflow-hidden bg-[#0B132B] ring-1 ring-inset ring-white/10",
        aspectClass,
      )
    : cn("relative overflow-hidden rounded-md border border-border/50 bg-[#0B132B]", aspectClass);

  if (media.type === "widget") {
    return (
      <div className={frameClass}>
        {media.widgetUrl ? (
          <iframe
            title={media.widgetTitle ?? "Partner opt-in"}
            src={media.widgetUrl}
            className="h-full w-full border-0"
            sandbox="allow-scripts allow-same-origin allow-forms"
            loading="lazy"
          />
        ) : (
          <div className="grid h-full place-items-center p-4 text-center text-xs text-muted-foreground">
            Partner mini-app loads here — configure widget URL in campaign settings.
          </div>
        )}
      </div>
    );
  }

  if (media.type === "video") {
    return (
      <div className={cn(frameClass, "bg-black")}>
        <video
          src={media.src ?? src}
          poster={media.posterUrl ?? undefined}
          className="h-full w-full object-cover"
          autoPlay
          loop
          muted
          playsInline
        />
      </div>
    );
  }

  return (
    <div className={cn(frameClass, !edgeToEdge && "bg-surface-2")}>
      <img
        src={src}
        alt=""
        className="block h-full w-full object-cover object-center"
        loading="lazy"
      />
    </div>
  );
}

export function HopeThreadSponsorAd({
  postId,
  match,
  onEngagement,
  className,
}: HopeThreadSponsorAdProps) {
  const navigate = useNavigate();
  const { user, openAuthModal } = useAuth();
  const { campaign } = match;

  const existingVoucher = useMemo(
    () => readHopeThreadVoucher(postId, campaign.id),
    [postId, campaign.id],
  );

  const [voucherPercent, setVoucherPercent] = useState<number | null>(
    existingVoucher?.percentOff ?? null,
  );
  const [goalFund, setGoalFund] = useState(() =>
    user ? readHopeGoalFundBalance(user.id) : 0,
  );
  const [lastSpin, setLastSpin] = useState<string | null>(null);

  const registerEngagement = useCallback(() => {
    onEngagement?.();
    if (user) {
      const next = contributeHopeGoalFund(user.id);
      setGoalFund(next);
    }
  }, [onEngagement, user]);

  const requireAuth = (): boolean => {
    if (user) return true;
    openAuthModal("Sign in to claim hope discounts and spin rewards.");
    return false;
  };

  const handleClaimDiscount = () => {
    if (!requireAuth()) return;
    if (voucherPercent != null) {
      toast.info(`You already claimed ${voucherPercent}% off for this hope.`);
      return;
    }
    registerEngagement();
    const percent = randomDiscountPercent(campaign.discountMinPercent, campaign.discountMaxPercent);
    saveHopeThreadVoucher({
      postId,
      campaignId: campaign.id,
      percentOff: percent,
      claimedAt: new Date().toISOString(),
    });
    setVoucherPercent(percent);
    toast.success(`Hope discount locked: ${percent}% off`, {
      description: "Apply at checkout on the sponsor offer.",
    });
  };

  const handleSpinComplete = (prize: string) => {
    const credit = parseSpinPrizeGoalFundCredit(prize);
    onEngagement?.();
    setLastSpin(prize);
    if (user) {
      const next = contributeHopeGoalFund(user.id, credit);
      setGoalFund(next);
      toast.success(`You won ${prize}!`, {
        description: `$${credit.toFixed(2)} Goal Fund credit applied · Balance $${next.toFixed(2)}`,
      });
      return;
    }
    toast.success(`You won ${prize}!`, {
      description: "Sign in to apply Goal Fund credit to your account.",
    });
  };

  const handlePrimaryCta = () => {
    registerEngagement();
    const link = campaign.deepLink;
    if (link.kind === "external") {
      window.open(link.url, "_blank", "noopener,noreferrer");
      return;
    }
    void navigate({
      to: "/shop",
      search: { tab: "shopping", sku: link.sku },
    });
  };

  const ctaLabel =
    campaign.deepLink.kind === "external"
      ? campaign.deepLink.label ?? "Open partner offer"
      : "One-click buy";

  return (
    <article
      className={cn("", className)}
      aria-label={`${campaign.badgeLabel} from ${campaign.sponsorName}`}
    >
        <div className="space-y-2 px-3 pt-3 sm:px-4 sm:pt-4">
        <header className="flex items-start gap-2">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-amber-500/15 text-amber-400">
            <Megaphone className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
                {campaign.sponsorName}
              </span>
              <Badge
                variant="outline"
                className="border-amber-400/50 bg-amber-500/15 text-[9px] text-amber-100 shadow-sm backdrop-blur-sm"
              >
                {campaign.badgeLabel}
              </Badge>
            </div>
            {match.matchedTerms.length > 0 && (
              <p className="mt-0.5 text-[10px] text-muted-foreground">
                Matched: {match.matchedTerms.slice(0, 4).join(", ")}
                {match.matchedTerms.length > 4 ? "…" : ""}
              </p>
            )}
          </div>
        </header>

        <h4 className="text-sm font-semibold leading-snug text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
          {campaign.headline}
        </h4>
        <p className="text-xs leading-relaxed text-slate-200/90 drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)]">
          {campaign.body}
        </p>
        </div>

        <SponsorMedia match={match} edgeToEdge />

        <div className="space-y-2 px-3 pb-3 sm:px-4 sm:pb-4">
        {match.productTitle ? (
          <div className="mt-2 flex items-center gap-2 rounded-md border border-white/10 bg-[#0B132B]/75 px-2 py-1.5 backdrop-blur-sm">
            <Store className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span className="min-w-0 flex-1 truncate text-[11px] font-medium">
              {match.productTitle}
            </span>
            {match.productPrice != null && (
              <span className="text-[11px] font-semibold text-primary">
                {formatUsd(match.productPrice)}
              </span>
            )}
          </div>
        ) : null}

        <p className="mt-2 text-[10px] leading-snug text-emerald-400/90">
          Interacting with this sponsor contribution adds $0.05 to your Goal Fund progress!
          {user ? (
            <span className="ml-1 font-medium text-emerald-300">
              Balance: ${goalFund.toFixed(2)}
            </span>
          ) : null}
        </p>

        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]">
          <div className="flex flex-col gap-2">
            <Button
              type="button"
              size="sm"
              className="h-8 w-full text-[11px]"
              onClick={handleClaimDiscount}
            >
              <Gift className="mr-1.5 h-3.5 w-3.5" />
              {voucherPercent != null
                ? `Claimed ${voucherPercent}% hope discount`
                : "Claim hope discount"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="h-8 w-full text-[11px]"
              onClick={handlePrimaryCta}
            >
              {campaign.deepLink.kind === "external" ? (
                <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
              ) : (
                <ShoppingBag className="mr-1.5 h-3.5 w-3.5" />
              )}
              {ctaLabel}
            </Button>
            {campaign.deepLink.kind === "marketplace" && (
              <Button
                asChild
                type="button"
                size="sm"
                variant="ghost"
                className="h-7 w-full text-[10px] text-muted-foreground"
              >
                <Link
                  to="/shop"
                  search={{ tab: "shopping", sku: campaign.deepLink.sku }}
                  onClick={registerEngagement}
                >
                  View in marketplace
                </Link>
              </Button>
            )}
            <SponsorAdCommentHintBar className="mt-1" />
          </div>
          <div className="overflow-hidden rounded-md border border-white/10 bg-[#0B132B]/85 p-2 backdrop-blur-sm sm:w-[132px] sm:shrink-0">
            <p className="mb-1 text-center text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
              Spin-to-win
            </p>
            <HopeThreadSpinWheel
              prizes={campaign.spinPrizes}
              onBeforeSpin={requireAuth}
              onSpinComplete={handleSpinComplete}
            />
            {lastSpin ? (
              <p className="mt-1 text-center text-[9px] text-primary">
                <Sparkles className="mr-0.5 inline h-2.5 w-2.5" />
                {lastSpin}
              </p>
            ) : null}
          </div>
        </div>
        </div>
    </article>
  );
}
