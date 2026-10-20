import type { HopeThreadAdVoucher } from "@/types/hope-thread-ad";

const VOUCHERS_KEY = "pivoton:hope-thread-ad-vouchers";
const GOAL_FUND_KEY = "pivoton:hope-thread-ad-goal-fund";
const MICRO_CONTRIBUTION = 0.05;

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(value));
}

export function voucherStorageKey(postId: string, campaignId: string): string {
  return `${postId}:${campaignId}`;
}

export function readHopeThreadVoucher(
  postId: string,
  campaignId: string,
): HopeThreadAdVoucher | null {
  const map = readJson<Record<string, HopeThreadAdVoucher>>(VOUCHERS_KEY, {});
  return map[voucherStorageKey(postId, campaignId)] ?? null;
}

export function saveHopeThreadVoucher(voucher: HopeThreadAdVoucher): void {
  const map = readJson<Record<string, HopeThreadAdVoucher>>(VOUCHERS_KEY, {});
  map[voucherStorageKey(voucher.postId, voucher.campaignId)] = voucher;
  writeJson(VOUCHERS_KEY, map);
}

export function readHopeGoalFundBalance(userId: string): number {
  const map = readJson<Record<string, number>>(GOAL_FUND_KEY, {});
  return map[userId] ?? 0;
}

/** Adds micro-sponsorship when user engages with a thread ad. */
export function contributeHopeGoalFund(userId: string, amount = MICRO_CONTRIBUTION): number {
  const map = readJson<Record<string, number>>(GOAL_FUND_KEY, {});
  const next = Math.round(((map[userId] ?? 0) + amount) * 100) / 100;
  map[userId] = next;
  writeJson(GOAL_FUND_KEY, map);
  return next;
}

export function randomDiscountPercent(min: number, max: number): number {
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  return Math.floor(lo + Math.random() * (hi - lo + 1));
}

/** Parse sponsor spin copy into a Goal Fund credit amount. */
export function parseSpinPrizeGoalFundCredit(prize: string): number {
  const normalized = prize.toLowerCase();
  const dollarMatch = prize.match(/\$\s*(\d+(?:\.\d+)?)/);
  if (dollarMatch) {
    return Math.max(0.05, Math.round(parseFloat(dollarMatch[1]!) * 100) / 100);
  }
  if (normalized.includes("fund")) return 0.1;
  if (normalized.includes("%")) return 0.08;
  if (normalized.includes("free")) return 0.15;
  return 0.25;
}
