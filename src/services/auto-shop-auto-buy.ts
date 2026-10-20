const AUTO_BUY_KEY = "pivoton:auto-shop-auto-buy";
export const GLOBAL_AUTO_BUY_MASTER_ID = "__global_auto_buy_all__";

type AutoBuyStore = Record<string, Record<string, boolean>>;

function accountKey(userId: string | null | undefined): string {
  return userId?.trim() ? userId : "guest";
}

function readStore(): AutoBuyStore {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(AUTO_BUY_KEY);
    return raw ? (JSON.parse(raw) as AutoBuyStore) : {};
  } catch {
    return {};
  }
}

function writeStore(store: AutoBuyStore): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(AUTO_BUY_KEY, JSON.stringify(store));
}

export function readAutoBuyEnabled(
  userId: string | null | undefined,
  scheduledItemId: string,
): boolean {
  const store = readStore();
  return store[accountKey(userId)]?.[scheduledItemId] ?? false;
}

export function saveAutoBuyEnabled(
  userId: string | null | undefined,
  scheduledItemId: string,
  enabled: boolean,
): void {
  const store = readStore();
  const key = accountKey(userId);
  const account = { ...(store[key] ?? {}), [scheduledItemId]: enabled };
  store[key] = account;
  writeStore(store);
}

export function readAllAutoBuyFlags(userId: string | null | undefined): Record<string, boolean> {
  const store = readStore();
  return { ...(store[accountKey(userId)] ?? {}) };
}

export function readGlobalAutoBuyAll(userId: string | null | undefined): boolean {
  return readAutoBuyEnabled(userId, GLOBAL_AUTO_BUY_MASTER_ID);
}

export function saveGlobalAutoBuyAll(
  userId: string | null | undefined,
  enabled: boolean,
): void {
  saveAutoBuyEnabled(userId, GLOBAL_AUTO_BUY_MASTER_ID, enabled);
}

export function cascadeAutoBuyForScheduledItems(
  userId: string | null | undefined,
  scheduledItemIds: string[],
  enabled: boolean,
): void {
  const store = readStore();
  const key = accountKey(userId);
  const account = { ...(store[key] ?? {}) };
  for (const id of scheduledItemIds) {
    account[id] = enabled;
  }
  account[GLOBAL_AUTO_BUY_MASTER_ID] = enabled;
  store[key] = account;
  writeStore(store);
}
