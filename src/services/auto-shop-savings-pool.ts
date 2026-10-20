const SAVINGS_POOL_KEY = "pivoton:auto-shop-savings-pool";

export interface AutoShopSavingsPoolState {
  accumulatedPool: number;
  /** Hope post IDs paused after overspend until pool replenishes past threshold. */
  pausedGoalPostIds: string[];
  lastDayKey: string;
  lastDaySpend: number;
  lastDailyAllocation: number;
}

const DEFAULT_POOL: AutoShopSavingsPoolState = {
  accumulatedPool: 0,
  pausedGoalPostIds: [],
  lastDayKey: "",
  lastDaySpend: 0,
  lastDailyAllocation: 25,
};

function accountKey(userId: string | null | undefined): string {
  return userId?.trim() ? userId : "guest";
}

type PoolStore = Record<string, AutoShopSavingsPoolState>;

function readStore(): PoolStore {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(SAVINGS_POOL_KEY);
    return raw ? (JSON.parse(raw) as PoolStore) : {};
  } catch {
    return {};
  }
}

function writeStore(store: PoolStore): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(SAVINGS_POOL_KEY, JSON.stringify(store));
}

export function readSavingsPool(userId: string | null | undefined): AutoShopSavingsPoolState {
  const store = readStore();
  return store[accountKey(userId)] ?? { ...DEFAULT_POOL };
}

export function saveSavingsPool(
  userId: string | null | undefined,
  state: AutoShopSavingsPoolState,
): AutoShopSavingsPoolState {
  const store = readStore();
  store[accountKey(userId)] = state;
  writeStore(store);
  return state;
}

/**
 * Rolls daily surplus into the pool when the calendar day changes and tracks overspend pauses.
 */
export function syncSavingsPoolWithBudget(input: {
  userId: string | null | undefined;
  dayKey: string;
  spentToday: number;
  dailyAllocation: number;
  overDaily: boolean;
}): AutoShopSavingsPoolState {
  const current = readSavingsPool(input.userId);
  let next: AutoShopSavingsPoolState = { ...current };

  if (current.lastDayKey && current.lastDayKey !== input.dayKey) {
    const surplus = Math.max(0, current.lastDailyAllocation - current.lastDaySpend);
    next.accumulatedPool = Math.round((next.accumulatedPool + surplus) * 100) / 100;

    if (current.lastDaySpend > current.lastDailyAllocation) {
      next.pausedGoalPostIds = [...new Set(next.pausedGoalPostIds)];
    }
  }

  if (input.overDaily) {
    next.pausedGoalPostIds = [...new Set(next.pausedGoalPostIds)];
  }

  next.lastDayKey = input.dayKey;
  next.lastDaySpend = input.spentToday;
  next.lastDailyAllocation = input.dailyAllocation;

  return saveSavingsPool(input.userId, next);
}

export function consumePoolForPurchase(
  userId: string | null | undefined,
  amount: number,
): AutoShopSavingsPoolState {
  const current = readSavingsPool(userId);
  return saveSavingsPool(userId, {
    ...current,
    accumulatedPool: Math.max(0, Math.round((current.accumulatedPool - amount) * 100) / 100),
  });
}

export function clearGoalPause(
  userId: string | null | undefined,
  hopePostId: string,
): AutoShopSavingsPoolState {
  const current = readSavingsPool(userId);
  return saveSavingsPool(userId, {
    ...current,
    pausedGoalPostIds: current.pausedGoalPostIds.filter((id) => id !== hopePostId),
  });
}

export function pauseAllGoalsOnOverspend(
  userId: string | null | undefined,
  hopePostIds: string[],
): AutoShopSavingsPoolState {
  const current = readSavingsPool(userId);
  return saveSavingsPool(userId, {
    ...current,
    pausedGoalPostIds: [...new Set([...current.pausedGoalPostIds, ...hopePostIds])],
  });
}

export function reconcileGoalPauses(input: {
  userId: string | null | undefined;
  hopeLocks: { hopePostId: string; targetBudget: number }[];
  pool: AutoShopSavingsPoolState;
  spendingBlocked: boolean;
}): AutoShopSavingsPoolState {
  const { userId, hopeLocks, pool, spendingBlocked } = input;

  if (spendingBlocked) {
    return pauseAllGoalsOnOverspend(
      userId,
      hopeLocks.map((lock) => lock.hopePostId),
    );
  }

  const stillPaused = pool.pausedGoalPostIds.filter((postId) => {
    const lock = hopeLocks.find((entry) => entry.hopePostId === postId);
    if (!lock) return false;
    return pool.accumulatedPool < lock.targetBudget * 0.99;
  });

  return saveSavingsPool(userId, {
    ...pool,
    pausedGoalPostIds: stillPaused,
  });
}
