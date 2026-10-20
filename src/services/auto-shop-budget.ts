import { computeDefaultDailyAllocation } from "@/lib/auto-shop-daily-budget";

const AUTO_SHOP_KEY = "pivoton:auto-shop-budget";

export interface HopeGoalLock {
  hopePostId: string;
  label: string;
  targetBudget: number;
  sku?: string | null;
  createdAt: string;
}

export interface AutoShopBudgetSettings {
  monthlyCap: number;
  dailyAllocation: number;
  /** User completed AI approval for a custom daily amount above the recommended cap. */
  dailyAllocationAiApproved?: boolean;
  aiApprovedDailyAllocation?: number | null;
  hopeLocks: HopeGoalLock[];
  spentThisMonth: number;
  spentToday: number;
  monthKey: string;
  dayKey: string;
  lastWarningAt: string | null;
}

const DEFAULT_SETTINGS: AutoShopBudgetSettings = {
  monthlyCap: 500,
  dailyAllocation: computeDefaultDailyAllocation(500),
  hopeLocks: [],
  spentThisMonth: 0,
  spentToday: 0,
  monthKey: "",
  dayKey: "",
  lastWarningAt: null,
};

function accountKey(userId: string | null | undefined): string {
  return userId?.trim() ? userId : "guest";
}

function currentMonthKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function currentDayKey(): string {
  const d = new Date();
  return `${currentMonthKey()}-${String(d.getDate()).padStart(2, "0")}`;
}

function normalizeSettings(raw: AutoShopBudgetSettings): AutoShopBudgetSettings {
  const monthKey = currentMonthKey();
  const dayKey = currentDayKey();
  return {
    ...raw,
    spentThisMonth: raw.monthKey === monthKey ? raw.spentThisMonth : 0,
    spentToday: raw.dayKey === dayKey ? raw.spentToday : 0,
    monthKey,
    dayKey,
  };
}

type AutoShopStore = Record<string, AutoShopBudgetSettings>;

function readStore(): AutoShopStore {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(AUTO_SHOP_KEY);
    return raw ? (JSON.parse(raw) as AutoShopStore) : {};
  } catch {
    return {};
  }
}

function writeStore(store: AutoShopStore): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(AUTO_SHOP_KEY, JSON.stringify(store));
}

export function readAutoShopSettings(userId: string | null | undefined): AutoShopBudgetSettings {
  const store = readStore();
  const saved = store[accountKey(userId)];
  if (!saved) {
    return normalizeSettings({ ...DEFAULT_SETTINGS });
  }
  return normalizeSettings(saved);
}

export function saveAutoShopSettings(
  userId: string | null | undefined,
  settings: AutoShopBudgetSettings,
): AutoShopBudgetSettings {
  const normalized = normalizeSettings(settings);
  const store = readStore();
  store[accountKey(userId)] = normalized;
  writeStore(store);
  return normalized;
}

export function upsertHopeGoalLock(
  userId: string | null | undefined,
  lock: Omit<HopeGoalLock, "createdAt"> & { createdAt?: string },
): AutoShopBudgetSettings {
  const current = readAutoShopSettings(userId);
  const without = current.hopeLocks.filter((h) => h.hopePostId !== lock.hopePostId);
  const next: AutoShopBudgetSettings = {
    ...current,
    hopeLocks: [
      ...without,
      {
        hopePostId: lock.hopePostId,
        label: lock.label,
        targetBudget: lock.targetBudget,
        sku: lock.sku ?? null,
        createdAt: lock.createdAt ?? new Date().toISOString(),
      },
    ],
  };
  return saveAutoShopSettings(userId, next);
}

export function removeHopeGoalLock(
  userId: string | null | undefined,
  hopePostId: string,
): AutoShopBudgetSettings {
  const current = readAutoShopSettings(userId);
  return saveAutoShopSettings(userId, {
    ...current,
    hopeLocks: current.hopeLocks.filter((lock) => lock.hopePostId !== hopePostId),
  });
}

export type RemainingBudgetHealth = "green" | "amber" | "red";

export function computeRemainingBudgetHealth(
  monthlyCap: number,
  monthlyRemaining: number,
  overMonthly: boolean,
): RemainingBudgetHealth {
  if (overMonthly || monthlyCap <= 0) return "red";
  const remainingRatio = monthlyRemaining / monthlyCap;
  if (remainingRatio > 0.3) return "green";
  if (remainingRatio >= 0.1) return "amber";
  return "red";
}

export interface CashFlowForecastInput {
  /** Pivoton wallet / spendable balance used as cash-flow hint. */
  availableBalance?: number;
}

/**
 * AI-style monthly safety cap from balance, cap, hope locks, and month progress.
 */
export function computeSystemForecastMaxLimit(
  settings: AutoShopBudgetSettings,
  cashFlow?: CashFlowForecastInput,
): number {
  const cap = Math.max(0, settings.monthlyCap);
  if (cap === 0) return 0;

  const balance = Math.max(0, cashFlow?.availableBalance ?? 0);
  const lockTotal = settings.hopeLocks.reduce((sum, lock) => sum + lock.targetBudget, 0);

  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dayOfMonth = now.getDate();
  const monthProgress = daysInMonth > 0 ? dayOfMonth / daysInMonth : 1;

  const daysRemaining = Math.max(1, daysInMonth - dayOfMonth + 1);
  const proratedBalanceAllowance =
    balance > 0 ? (balance / daysInMonth) * daysRemaining * 0.85 : cap * 0.9;

  let forecast = Math.min(cap, proratedBalanceAllowance);
  if (balance <= 0) {
    forecast = cap * (0.92 - monthProgress * 0.08);
  }

  forecast -= lockTotal * 0.08;
  forecast = Math.min(cap, Math.max(cap * 0.55, forecast));

  return Math.round(forecast * 100) / 100;
}

export function computeBudgetHealth(
  settings: AutoShopBudgetSettings,
  cashFlow?: CashFlowForecastInput,
): {
  monthlyRemaining: number;
  dailyRemaining: number;
  overMonthly: boolean;
  overDaily: boolean;
  utilizationPercent: number;
  remainingPercentOfCap: number;
  remainingHealth: RemainingBudgetHealth;
  systemForecastMaxLimit: number;
  capExceedsForecast: boolean;
} {
  const monthlyRemainingRaw = settings.monthlyCap - settings.spentThisMonth;
  const monthlyRemaining = Math.max(0, monthlyRemainingRaw);
  const dailyRemaining = Math.max(0, settings.dailyAllocation - settings.spentToday);
  const overMonthly = settings.spentThisMonth >= settings.monthlyCap;
  const overDaily = settings.spentToday >= settings.dailyAllocation;
  const utilizationPercent =
    settings.monthlyCap > 0
      ? Math.min(100, Math.round((settings.spentThisMonth / settings.monthlyCap) * 100))
      : 0;
  const remainingPercentOfCap =
    settings.monthlyCap > 0
      ? Math.max(0, Math.round((monthlyRemaining / settings.monthlyCap) * 100))
      : 0;
  const systemForecastMaxLimit = computeSystemForecastMaxLimit(settings, cashFlow);

  return {
    monthlyRemaining,
    dailyRemaining,
    overMonthly,
    overDaily,
    utilizationPercent,
    remainingPercentOfCap,
    remainingHealth: computeRemainingBudgetHealth(
      settings.monthlyCap,
      monthlyRemaining,
      overMonthly,
    ),
    systemForecastMaxLimit,
    capExceedsForecast: settings.monthlyCap > systemForecastMaxLimit,
  };
}

/** Simulated agent optimization copy for UI (deterministic from caps + locks). */
export function buildAutoShopOptimizationSummary(
  settings: AutoShopBudgetSettings,
  cashFlow?: CashFlowForecastInput,
): string {
  const health = computeBudgetHealth(settings, cashFlow);
  const lockTotal = settings.hopeLocks.reduce((s, l) => s + l.targetBudget, 0);
  const lockPhrase =
    settings.hopeLocks.length > 0
      ? `Agent monitoring ${settings.hopeLocks.length} hope lock(s)`
      : "Agent monitoring — no hope locks linked yet";

  const budgetPhrase = `${health.utilizationPercent}% of monthly cap used ($${health.monthlyRemaining.toFixed(2)} remaining out of $${health.systemForecastMaxLimit.toFixed(2)} forecast cap)`;

  const windowPhrase = health.overDaily
    ? "Next placement window when daily budget allows (daily cap reached)."
    : "Next placement window active when daily budget allows.";

  if (health.overMonthly) {
    return `${lockPhrase} · Monthly cap reached — $${health.monthlyRemaining.toFixed(2)} remaining out of $${health.systemForecastMaxLimit.toFixed(2)} forecast cap · Agent paused smart placements.`;
  }
  if (health.overDaily) {
    return `${lockPhrase} · ${budgetPhrase} · Daily allocation exhausted — agent reschedules unless you approve an override.`;
  }
  if (lockTotal > settings.monthlyCap) {
    return `${lockPhrase} · Hope locks exceed monthly cap · ${budgetPhrase} · Stagger goals or raise your cap.`;
  }
  if (health.capExceedsForecast) {
    return `${lockPhrase} · ${budgetPhrase} · Your cap exceeds the AI safety forecast — consider lowering to $${health.systemForecastMaxLimit.toFixed(2)} · ${windowPhrase}`;
  }
  return `${lockPhrase} · ${budgetPhrase} · ${windowPhrase}`;
}
