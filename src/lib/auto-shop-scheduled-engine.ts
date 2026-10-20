import {
  currentMenuDayKey,
  dailyRotationIndex,
  mealScheduleForSlot,
} from "@/lib/auto-shop-meal-schedule";
import type { ErpInventoryItem } from "@/types/erp";
import type { HopeGoalLock } from "@/services/auto-shop-budget";
import type { AutoShopSavingsPoolState } from "@/services/auto-shop-savings-pool";

export interface ScheduledProductAlternative {
  sku: string;
  name: string;
  price: number;
  image: string | null;
  isBestValue?: boolean;
}

export interface ScheduledPurchaseItem {
  id: string;
  sku: string;
  title: string;
  price: number;
  image: string | null;
  category: string;
  isUnlockedGoal?: boolean;
  eligibleToBuyToday?: boolean;
  priorityOrder?: number;
  hopePostId?: string;
  slotLabel?: string;
  slotId?: string;
  orderWindow?: string;
  autoPayTime?: string;
  menuDayKey?: string;
  rotateSkus: string[];
  suggestedAlternatives: ScheduledProductAlternative[];
  product: ErpInventoryItem;
}

const DAILY_ESSENTIAL_SLOTS: { id: string; label: string; keywords: string[]; maxShare: number }[] =
  [
    { id: "breakfast", label: "Breakfast", keywords: ["breakfast", "cereal", "oat", "coffee", "milk"], maxShare: 0.22 },
    { id: "lunch", label: "Lunch", keywords: ["lunch", "lunch box", "meal", "sandwich", "food"], maxShare: 0.32 },
    { id: "coffee", label: "Coffee", keywords: ["coffee", "espresso", "tea", "drink"], maxShare: 0.15 },
    { id: "groceries", label: "Groceries", keywords: ["grocery", "groceries", "delivery", "snack", "fruit"], maxShare: 0.35 },
  ];

function inStock(item: ErpInventoryItem): boolean {
  return item.warehouse_stock > 0;
}

function matchesKeywords(item: ErpInventoryItem, keywords: string[]): boolean {
  const hay = `${item.title} ${item.category} ${item.pivoton_sku}`.toLowerCase();
  return keywords.some((kw) => hay.includes(kw));
}

function priceBandItems(catalog: ErpInventoryItem[], centerPrice: number, limit = 8): ErpInventoryItem[] {
  const min = centerPrice * 0.75;
  const max = centerPrice * 1.25;
  return catalog
    .filter((item) => inStock(item) && item.unit_price >= min && item.unit_price <= max)
    .sort((a, b) => {
      const scoreA = a.cashback_percent / Math.max(a.unit_price, 1);
      const scoreB = b.cashback_percent / Math.max(b.unit_price, 1);
      return scoreB - scoreA;
    })
    .slice(0, limit);
}

export function buildSuggestedAlternativesForProduct(
  catalog: ErpInventoryItem[],
  primary: ErpInventoryItem,
): ScheduledProductAlternative[] {
  return toAlternatives(catalog, primary);
}

/** Gallery URLs for the same SKU (all catalog rows sharing pivoton_sku). */
export function buildSkuGalleryUrls(
  product: ErpInventoryItem,
  catalog?: ErpInventoryItem[],
): (string | null)[] {
  const urls: string[] = [];
  const add = (url?: string | null) => {
    if (url && !urls.includes(url)) urls.push(url);
  };
  add(product.image_url);
  if (catalog) {
    for (const row of catalog) {
      if (row.pivoton_sku === product.pivoton_sku) add(row.image_url);
    }
  }
  return urls.length > 0 ? urls : [null];
}

function toAlternatives(
  catalog: ErpInventoryItem[],
  primary: ErpInventoryItem,
): ScheduledProductAlternative[] {
  const band = priceBandItems(catalog, primary.unit_price, 6);
  const unique = [primary, ...band.filter((b) => b.pivoton_sku !== primary.pivoton_sku)].slice(
    0,
    3,
  );
  return unique.map((item, index) => ({
    sku: item.pivoton_sku,
    name: item.title,
    price: item.unit_price,
    image: item.image_url ?? null,
    isBestValue: index === 0,
  }));
}

function listEssentialCandidates(
  catalog: ErpInventoryItem[],
  slot: (typeof DAILY_ESSENTIAL_SLOTS)[number],
  dailyAllocation: number,
  usedSkus: Set<string>,
  maxPriceOverride?: number,
): ErpInventoryItem[] {
  const maxPrice = maxPriceOverride ?? dailyAllocation * slot.maxShare;
  const keywordMatches = catalog
    .filter(
      (item) =>
        inStock(item) &&
        !usedSkus.has(item.pivoton_sku) &&
        item.unit_price <= maxPrice &&
        matchesKeywords(item, slot.keywords),
    )
    .sort((a, b) => a.unit_price - b.unit_price);

  if (keywordMatches.length > 0) return keywordMatches;

  return catalog
    .filter(
      (item) =>
        inStock(item) &&
        !usedSkus.has(item.pivoton_sku) &&
        item.unit_price <= maxPrice,
    )
    .sort((a, b) => a.unit_price - b.unit_price);
}

function pickEssentialForSlot(
  catalog: ErpInventoryItem[],
  slot: (typeof DAILY_ESSENTIAL_SLOTS)[number],
  dailyAllocation: number,
  usedSkus: Set<string>,
  maxPriceOverride?: number,
  menuDayKey = currentMenuDayKey(),
): ErpInventoryItem | null {
  const candidates = listEssentialCandidates(
    catalog,
    slot,
    dailyAllocation,
    usedSkus,
    maxPriceOverride,
  );
  if (candidates.length === 0) return null;

  const rotationIndex = dailyRotationIndex(menuDayKey, slot.id, candidates.length);
  return candidates[rotationIndex] ?? candidates[0]!;
}

function resolveLockProduct(catalog: ErpInventoryItem[], lock: HopeGoalLock): ErpInventoryItem | null {
  if (lock.sku) {
    const exact = catalog.find(
      (item) => item.pivoton_sku.toLowerCase() === lock.sku!.toLowerCase(),
    );
    if (exact) return exact;
  }
  const byPrice = catalog
    .filter((item) => inStock(item) && Math.abs(item.unit_price - lock.targetBudget) < 0.01)
    .sort((a, b) => a.unit_price - b.unit_price);
  return byPrice[0] ?? null;
}

function buildItemFromProduct(
  product: ErpInventoryItem,
  catalog: ErpInventoryItem[],
  extra: Partial<ScheduledPurchaseItem>,
): ScheduledPurchaseItem {
  const band = priceBandItems(catalog, product.unit_price, 5);
  const rotateSkus = [
    product.pivoton_sku,
    ...band.map((b) => b.pivoton_sku).filter((sku) => sku !== product.pivoton_sku),
  ].slice(0, 4);

  return {
    id: extra.id ?? product.pivoton_sku,
    sku: product.pivoton_sku,
    title: product.title,
    price: product.unit_price,
    image: product.image_url ?? null,
    category: product.category,
    rotateSkus,
    suggestedAlternatives: toAlternatives(catalog, product),
    product,
    ...extra,
  };
}

export function computeGoalEligibility(input: {
  lock: HopeGoalLock;
  accumulatedSurplus: number;
  dailyAllocation: number;
  scheduledSum: number;
  spendingBlocked: boolean;
  isPaused: boolean;
}): boolean {
  const { lock, accumulatedSurplus, dailyAllocation, scheduledSum, spendingBlocked, isPaused } =
    input;
  if (spendingBlocked || isPaused) return false;
  const remaining =
    accumulatedSurplus + dailyAllocation - scheduledSum;
  return remaining >= lock.targetBudget - 0.001;
}

export function buildScheduledPurchaseCarousel(input: {
  catalog: ErpInventoryItem[];
  hopeLocks: HopeGoalLock[];
  dailyAllocation: number;
  savingsPool: AutoShopSavingsPoolState;
  overDaily: boolean;
  overMonthly: boolean;
}): {
  items: ScheduledPurchaseItem[];
  accumulatedSurplus: number;
  effectiveDailyPool: number;
  scheduledTotal: number;
  eligibleGoalCount: number;
  eligibleByHopePostId: Record<string, boolean>;
} {
  const { catalog, hopeLocks, dailyAllocation, savingsPool, overDaily, overMonthly } = input;
  const spendingBlocked = overDaily || overMonthly;
  const accumulatedSurplus = savingsPool.accumulatedPool;
  const effectiveDailyPool =
    Math.round((dailyAllocation + accumulatedSurplus) * 100) / 100;

  const items: ScheduledPurchaseItem[] = [];
  const usedSkus = new Set<string>();
  let scheduledSum = 0;
  const eligibleByHopePostId: Record<string, boolean> = {};

  const menuDayKey = currentMenuDayKey();

  for (const slot of DAILY_ESSENTIAL_SLOTS) {
    const remainingBudget = effectiveDailyPool - scheduledSum;
    if (remainingBudget <= 0) break;

    const candidates = listEssentialCandidates(
      catalog,
      slot,
      dailyAllocation,
      usedSkus,
      remainingBudget,
    );
    if (candidates.length === 0) continue;

    const rotationStart = dailyRotationIndex(menuDayKey, slot.id, candidates.length);
    let product: ErpInventoryItem | null = null;

    for (let offset = 0; offset < candidates.length; offset += 1) {
      const candidate = candidates[(rotationStart + offset) % candidates.length]!;
      if (scheduledSum + candidate.unit_price > effectiveDailyPool + 0.001) continue;
      product = candidate;
      break;
    }

    if (!product) continue;

    const schedule = mealScheduleForSlot(slot.id);
    usedSkus.add(product.pivoton_sku);
    scheduledSum = Math.round((scheduledSum + product.unit_price) * 100) / 100;
    items.push(
      buildItemFromProduct(product, catalog, {
        id: `daily-${slot.id}`,
        slotLabel: slot.label,
        slotId: slot.id,
        orderWindow: schedule.orderWindow,
        autoPayTime: schedule.autoPayTime,
        menuDayKey,
      }),
    );
  }

  const sortedLocks = [...hopeLocks].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  let eligibleGoalCount = 0;

  for (let index = 0; index < sortedLocks.length; index += 1) {
    const lock = sortedLocks[index]!;
    const isPaused = savingsPool.pausedGoalPostIds.includes(lock.hopePostId);
    const eligible = computeGoalEligibility({
      lock,
      accumulatedSurplus,
      dailyAllocation,
      scheduledSum,
      spendingBlocked,
      isPaused,
    });

    eligibleByHopePostId[lock.hopePostId] = eligible;
    if (!eligible) continue;

    const product =
      resolveLockProduct(catalog, lock) ??
      ({
        pivoton_sku: lock.sku ?? `hope-${lock.hopePostId}`,
        title: lock.label,
        category: "Hope Goal",
        unit_price: lock.targetBudget,
        cashback_percent: 0,
        warehouse_stock: 1,
        image_url: null,
      } satisfies ErpInventoryItem);

    const schedulePrice = lock.targetBudget;
    if (scheduledSum + schedulePrice > effectiveDailyPool + 0.001) {
      eligibleByHopePostId[lock.hopePostId] = false;
      continue;
    }

    if (usedSkus.has(product.pivoton_sku)) continue;

    usedSkus.add(product.pivoton_sku);
    scheduledSum = Math.round((scheduledSum + schedulePrice) * 100) / 100;
    eligibleGoalCount += 1;

    items.push(
      buildItemFromProduct(product, catalog, {
        id: `goal-${lock.hopePostId}`,
        isUnlockedGoal: true,
        eligibleToBuyToday: true,
        priorityOrder: index + 1,
        hopePostId: lock.hopePostId,
        price: schedulePrice,
      }),
    );
  }

  return {
    items,
    accumulatedSurplus,
    effectiveDailyPool,
    scheduledTotal: scheduledSum,
    eligibleGoalCount,
    eligibleByHopePostId,
  };
}

export function findCatalogItem(catalog: ErpInventoryItem[], sku: string): ErpInventoryItem | undefined {
  return catalog.find((item) => item.pivoton_sku === sku);
}
