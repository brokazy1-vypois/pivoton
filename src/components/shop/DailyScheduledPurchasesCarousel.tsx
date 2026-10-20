import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { ChevronLeft, ChevronRight, Clock, Loader2, Store, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatUsd } from "@/lib/pivoton-erp";
import { optimizeProductImageUrl } from "@/lib/product-image";
import {
  buildSkuGalleryUrls,
  findCatalogItem,
  type ScheduledPurchaseItem,
} from "@/lib/auto-shop-scheduled-engine";
import { cn } from "@/lib/utils";
import {
  cascadeAutoBuyForScheduledItems,
  readAutoBuyEnabled,
  readGlobalAutoBuyAll,
  saveAutoBuyEnabled,
  saveGlobalAutoBuyAll,
} from "@/services/auto-shop-auto-buy";
import type { ErpInventoryItem } from "@/types/erp";

export interface DailyScheduledPurchasesCarouselHandle {
  focusGoalCard: (hopePostId: string) => void;
}

interface DailyScheduledPurchasesCarouselProps {
  items: ScheduledPurchaseItem[];
  accumulatedSurplus: number;
  effectiveDailyPool: number;
  scheduledTotal: number;
  eligibleGoalCount: number;
  catalog: ErpInventoryItem[];
  loading?: boolean;
  highlightHopePostId?: string | null;
  userId?: string | null;
  onViewProduct: (item: ErpInventoryItem) => void;
  onCheckout: (item: ErpInventoryItem) => void;
}

const SCROLL_STEP = 340;
const HIGHLIGHT_MS = 2000;

function ScheduledCard({
  item,
  catalog,
  highlighted,
  userId,
  globalAutoBuy,
  onBreakGlobalAutoBuy,
  onViewProduct,
  onCheckout,
}: {
  item: ScheduledPurchaseItem;
  catalog: ErpInventoryItem[];
  highlighted?: boolean;
  userId?: string | null;
  globalAutoBuy: boolean;
  onBreakGlobalAutoBuy: () => void;
  onViewProduct: (item: ErpInventoryItem) => void;
  onCheckout: (item: ErpInventoryItem) => void;
}) {
  const [autoBuyEnabled, setAutoBuyEnabled] = useState(() =>
    globalAutoBuy ? true : readAutoBuyEnabled(userId, item.id),
  );
  const [imageHover, setImageHover] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [activeSkuIndex, setActiveSkuIndex] = useState(0);
  const alternatives = item.suggestedAlternatives;

  const activeSku =
    alternatives[activeSkuIndex]?.sku ?? alternatives[0]?.sku ?? item.sku;
  const activeProduct = findCatalogItem(catalog, activeSku) ?? item.product;

  const galleryUrls = useMemo(
    () => buildSkuGalleryUrls(activeProduct, catalog),
    [activeProduct, catalog],
  );

  useEffect(() => {
    setActiveSkuIndex(0);
    setCurrentImageIndex(0);
  }, [item.id]);

  useEffect(() => {
    setAutoBuyEnabled(globalAutoBuy ? true : readAutoBuyEnabled(userId, item.id));
  }, [globalAutoBuy, item.id, userId]);

  const orderWindow = item.orderWindow ?? "09:00 AM - 10:00 AM";
  const autoPayTime = item.autoPayTime ?? orderWindow.split("-")[0]?.trim() ?? "09:00 AM";

  const selectSkuIndex = (index: number) => {
    const clamped = Math.max(0, Math.min(alternatives.length - 1, index));
    setActiveSkuIndex(clamped);
    setCurrentImageIndex(0);
  };

  useEffect(() => {
    setCurrentImageIndex(0);
  }, [activeSku]);

  const cycleSku = (direction: -1 | 1) => {
    if (alternatives.length <= 1) return;
    selectSkuIndex((activeSkuIndex + direction + alternatives.length) % alternatives.length);
  };

  const cycleImage = (direction: -1 | 1) => {
    if (galleryUrls.length <= 1) return;
    setCurrentImageIndex(
      (currentImageIndex + direction + galleryUrls.length) % galleryUrls.length,
    );
  };

  const rawGallerySrc = galleryUrls[currentImageIndex] ?? galleryUrls[0] ?? null;
  const imageUrl = rawGallerySrc ? optimizeProductImageUrl(rawGallerySrc) : null;

  const displayPrice = item.isUnlockedGoal ? item.price : activeProduct.unit_price;

  return (
    <div
      data-scheduled-card
      data-hope-post-id={item.hopePostId ?? ""}
      className={cn(
        "flex min-w-[280px] max-w-[320px] snap-start flex-col rounded-xl border bg-slate-900/90 p-4 transition-all duration-300",
        highlighted
          ? "scale-105 border-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.45)] ring-2 ring-emerald-400/60"
          : "border-slate-800 hover:border-slate-700",
      )}
    >
      <div>
        {item.eligibleToBuyToday ? (
          <Badge className="mb-2 border border-emerald-500/30 bg-emerald-500/20 text-[10px] font-bold uppercase text-emerald-400 hover:bg-emerald-500/20">
            🚀 Eligible to Buy Today!
          </Badge>
        ) : null}

        <div className="mb-2 flex items-center justify-between gap-2">
          {item.slotLabel ? (
            <Badge variant="secondary" className="text-[10px] font-bold">
              {item.slotLabel}
            </Badge>
          ) : (
            <span />
          )}
          {!item.isUnlockedGoal ? (
            <div className="flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800/80 px-2 py-0.5 font-mono text-[10px] text-emerald-400">
              <Clock className="h-3 w-3 shrink-0" />
              <span>Order window: {orderWindow}</span>
            </div>
          ) : null}
        </div>

        <div
          className="group/image relative mb-3 flex h-36 items-center justify-center overflow-hidden rounded-lg bg-slate-800/50 p-2"
          onMouseEnter={() => setImageHover(true)}
          onMouseLeave={() => setImageHover(false)}
        >
          {imageUrl ? (
            <img
              key={`${activeSku}-${currentImageIndex}`}
              src={imageUrl}
              alt={activeProduct.title}
              className="max-h-full object-contain transition-transform duration-300 group-hover/image:scale-105"
            />
          ) : (
            <Store className="h-8 w-8 text-muted-foreground" />
          )}

          {imageHover && galleryUrls.length > 1 ? (
            <>
              <button
                type="button"
                aria-label="Previous product image"
                onClick={(e) => {
                  e.stopPropagation();
                  cycleImage(-1);
                }}
                className="absolute left-1 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-slate-600/70 bg-slate-900/70 text-slate-200 backdrop-blur-sm hover:border-emerald-500/50 hover:text-emerald-300"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Next product image"
                onClick={(e) => {
                  e.stopPropagation();
                  cycleImage(1);
                }}
                className="absolute right-1 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-slate-600/70 bg-slate-900/70 text-slate-200 backdrop-blur-sm hover:border-emerald-500/50 hover:text-emerald-300"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <div className="absolute bottom-1.5 left-1/2 flex -translate-x-1/2 gap-1">
                {galleryUrls.map((_, idx) => (
                  <span
                    key={idx}
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      idx === currentImageIndex ? "bg-emerald-400" : "bg-slate-500/80",
                    )}
                  />
                ))}
              </div>
            </>
          ) : null}
        </div>

        <div className="mb-2 flex items-start justify-between gap-2">
          <h4 className="line-clamp-2 text-sm font-semibold text-slate-200">{activeProduct.title}</h4>
          <span className="shrink-0 text-sm font-bold text-emerald-400">
            {formatUsd(displayPrice)}
          </span>
        </div>
        <Badge className="bg-gold/90 text-[10px] text-gold-foreground">{activeProduct.category}</Badge>

        <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-950/60 p-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <Zap
              className={cn(
                "h-3.5 w-3.5 shrink-0",
                autoBuyEnabled ? "animate-pulse text-emerald-400" : "text-slate-500",
              )}
            />
            <span className="truncate text-[11px] font-medium text-slate-300">
              {autoBuyEnabled
                ? globalAutoBuy
                  ? "Auto-Buy Enabled"
                  : "⚡ Auto-Buy ON"
                : "Manual Schedule"}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={autoBuyEnabled}
            aria-label="Toggle auto-buy"
            onClick={() => {
              const next = !autoBuyEnabled;
              if (globalAutoBuy && !next) {
                onBreakGlobalAutoBuy();
              }
              setAutoBuyEnabled(next);
              saveAutoBuyEnabled(userId, item.id, next);
            }}
            className={cn(
              "relative inline-flex h-5 w-10 shrink-0 items-center rounded-full transition-colors",
              autoBuyEnabled ? "bg-emerald-500" : "bg-slate-700",
            )}
          >
            <span
              className={cn(
                "inline-block h-3.5 w-3.5 transform rounded-full bg-slate-950 transition-transform",
                autoBuyEnabled ? "translate-x-5" : "translate-x-1",
              )}
            />
          </button>
        </div>

        <p className="mt-2 flex items-center gap-1 text-[10px] font-normal not-italic text-slate-400">
          {autoBuyEnabled
            ? `🤖 Agent will auto-pay at ${autoPayTime}`
            : "Requires manual confirmation to purchase."}
        </p>

        <div className="mt-2 flex gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 flex-1 text-xs"
            onClick={() => onViewProduct(activeProduct)}
          >
            View
          </Button>
          <Button
            type="button"
            size="sm"
            className={cn(
              "h-8 flex-1 text-xs font-bold",
              autoBuyEnabled &&
                "border border-emerald-500/40 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/20",
            )}
            disabled={autoBuyEnabled}
            onClick={() => {
              if (!autoBuyEnabled) onCheckout(activeProduct);
            }}
          >
            {autoBuyEnabled
              ? "Auto-Scheduled"
              : item.isUnlockedGoal
                ? "Buy"
                : "Schedule"}
          </Button>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous suggested SKU"
            disabled={alternatives.length <= 1}
            onClick={() => cycleSku(-1)}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-700/60 bg-slate-900/60 text-slate-300 backdrop-blur-sm hover:border-emerald-500/40 hover:text-emerald-300 disabled:opacity-30"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          <div className="grid min-w-0 flex-1 grid-cols-3 gap-1.5">
            {alternatives.map((alt, index) => (
              <button
                key={`${alt.sku}-${index}`}
                type="button"
                onClick={() => selectSkuIndex(index)}
                className={cn(
                  "rounded-lg border p-2 text-left transition-colors",
                  index === activeSkuIndex
                    ? "border-emerald-500 bg-emerald-500/10 shadow-[0_0_12px_rgba(16,185,129,0.25)]"
                    : "border-slate-700 bg-slate-800/60 hover:border-slate-600",
                )}
              >
                {alt.isBestValue && index === activeSkuIndex ? (
                  <p className="mb-1 text-[8px] font-semibold leading-tight text-emerald-300">
                    ✨ Best Value
                  </p>
                ) : null}
                <p className="line-clamp-2 text-[9px] font-medium text-slate-200">{alt.name}</p>
                <p className="mt-1 text-[9px] text-emerald-400">{formatUsd(alt.price)}</p>
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-label="Next suggested SKU"
            disabled={alternatives.length <= 1}
            onClick={() => cycleSku(1)}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-700/60 bg-slate-900/60 text-slate-300 backdrop-blur-sm hover:border-emerald-500/40 hover:text-emerald-300 disabled:opacity-30"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <p className="text-center text-[9px] text-muted-foreground">
          Suggested SKU {activeSkuIndex + 1}/{alternatives.length} · tap pill or arrows to switch
        </p>
      </div>
    </div>
  );
}

export const DailyScheduledPurchasesCarousel = forwardRef<
  DailyScheduledPurchasesCarouselHandle,
  DailyScheduledPurchasesCarouselProps
>(function DailyScheduledPurchasesCarousel(
  {
    items,
    accumulatedSurplus,
    effectiveDailyPool,
    scheduledTotal,
    eligibleGoalCount,
    catalog,
    loading,
    highlightHopePostId,
    userId,
    onViewProduct,
    onCheckout,
  },
  ref,
) {
  const carouselRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [localHighlight, setLocalHighlight] = useState<string | null>(null);
  const [globalAutoBuy, setGlobalAutoBuy] = useState(() => readGlobalAutoBuyAll(userId));

  const activeHighlight = highlightHopePostId ?? localHighlight;

  const scheduledItemIds = useMemo(() => items.map((item) => item.id), [items]);

  useEffect(() => {
    setGlobalAutoBuy(readGlobalAutoBuyAll(userId));
  }, [userId]);

  useEffect(() => {
    if (!globalAutoBuy || scheduledItemIds.length === 0) return;
    cascadeAutoBuyForScheduledItems(userId, scheduledItemIds, true);
  }, [globalAutoBuy, scheduledItemIds, userId]);

  const handleGlobalAutoBuyToggle = () => {
    const next = !globalAutoBuy;
    setGlobalAutoBuy(next);
    saveGlobalAutoBuyAll(userId, next);
    cascadeAutoBuyForScheduledItems(userId, scheduledItemIds, next);
  };

  const handleBreakGlobalAutoBuy = () => {
    setGlobalAutoBuy(false);
    saveGlobalAutoBuyAll(userId, false);
  };

  const updateScrollButtons = useCallback(() => {
    const el = carouselRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 10);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 10);
  }, []);

  useEffect(() => {
    updateScrollButtons();
    const el = carouselRef.current;
    if (!el) return;
    el.addEventListener("scroll", updateScrollButtons, { passive: true });
    const ro = new ResizeObserver(updateScrollButtons);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", updateScrollButtons);
      ro.disconnect();
    };
  }, [items.length, updateScrollButtons]);

  const scrollCarousel = (direction: "left" | "right") => {
    carouselRef.current?.scrollBy({
      left: direction === "left" ? -SCROLL_STEP : SCROLL_STEP,
      behavior: "smooth",
    });
  };

  const focusGoalCard = useCallback((hopePostId: string) => {
    const root = document.getElementById("scheduled-carousel-container");
    root?.scrollIntoView({ behavior: "smooth", block: "start" });

    window.setTimeout(() => {
      const card = carouselRef.current?.querySelector(
        `[data-hope-post-id="${hopePostId}"]`,
      ) as HTMLElement | null;
      card?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      setLocalHighlight(hopePostId);
      window.setTimeout(() => setLocalHighlight(null), HIGHLIGHT_MS);
    }, 350);
  }, []);

  useImperativeHandle(ref, () => ({ focusGoalCard }), [focusGoalCard]);

  const headerHint = useMemo(() => {
    const budgetLine = `$${scheduledTotal.toFixed(2)} scheduled of $${effectiveDailyPool.toFixed(2)} effective pool ($${accumulatedSurplus.toFixed(2)} surplus + daily cap)`;
    if (eligibleGoalCount > 0) {
      return `${eligibleGoalCount} hope goal(s) in today's plan · ${budgetLine}.`;
    }
    return `${budgetLine} — accumulate surplus from prior days to unlock hope goals.`;
  }, [accumulatedSurplus, effectiveDailyPool, eligibleGoalCount, scheduledTotal]);

  return (
    <div
      id="scheduled-carousel-container"
      className="group relative rounded-2xl border border-slate-800 bg-slate-900/60 p-6"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-100">
            <span aria-hidden>🛒</span>
            Scheduled Daily Purchases &amp; AI Goal Unlocks
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            AI forecasted daily expenditures &amp; accumulated savings goal unlocks.
          </p>
          <p className="mt-1 text-[11px] text-emerald-300/90">{headerHint}</p>
          {globalAutoBuy ? (
            <span className="mt-2 inline-flex rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-medium text-emerald-300">
              🤖 AI Authorized for All Today&apos;s Orders
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-1.5 shadow-inner">
            <Zap
              className={cn(
                "h-3.5 w-3.5",
                globalAutoBuy ? "animate-pulse text-emerald-400" : "text-slate-500",
              )}
            />
            <span className="text-xs font-semibold text-slate-200">
              {globalAutoBuy ? "Auto-Buy All ON" : "Auto-Buy Daily Schedule"}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={globalAutoBuy}
              aria-label="Master auto-buy all scheduled items"
              onClick={handleGlobalAutoBuyToggle}
              disabled={items.length === 0}
              className={cn(
                "relative inline-flex h-5 w-10 shrink-0 items-center rounded-full transition-colors disabled:opacity-40",
                globalAutoBuy
                  ? "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.4)]"
                  : "border border-slate-700 bg-slate-800",
              )}
            >
              <span
                className={cn(
                  "inline-block h-3.5 w-3.5 transform rounded-full bg-slate-950 transition-transform",
                  globalAutoBuy ? "translate-x-5" : "translate-x-1",
                )}
              />
            </button>
          </div>

          <span className="shrink-0 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-400">
            Auto-Synced
          </span>
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[200px] items-center justify-center text-sm text-muted-foreground">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Syncing catalog for today&apos;s plan…
        </div>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No scheduled items fit today&apos;s effective pool — lower essentials or grow accumulated
          surplus.
        </p>
      ) : (
        <div className="relative">
          {canScrollLeft ? (
            <button
              type="button"
              aria-label="Scroll carousel left"
              onClick={() => scrollCarousel("left")}
              className="absolute left-2 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-slate-700/60 bg-slate-900/60 text-slate-200 shadow-md backdrop-blur-md transition-all hover:scale-110 hover:border-emerald-500/50 hover:bg-slate-800/90 hover:text-emerald-400 hover:shadow-lg"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          ) : null}

          {canScrollRight ? (
            <button
              type="button"
              aria-label="Scroll carousel right"
              onClick={() => scrollCarousel("right")}
              className="absolute right-2 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-slate-700/60 bg-slate-900/60 text-slate-200 shadow-md backdrop-blur-md transition-all hover:scale-110 hover:border-emerald-500/50 hover:bg-slate-800/90 hover:text-emerald-400 hover:shadow-lg"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          ) : null}

          <div
            ref={carouselRef}
            className="custom-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4"
          >
            {items.map((item) => (
              <ScheduledCard
                key={item.id}
                item={item}
                catalog={catalog}
              highlighted={Boolean(
                item.hopePostId && activeHighlight === item.hopePostId,
              )}
              userId={userId}
              globalAutoBuy={globalAutoBuy}
              onBreakGlobalAutoBuy={handleBreakGlobalAutoBuy}
              onViewProduct={onViewProduct}
              onCheckout={onCheckout}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
});
