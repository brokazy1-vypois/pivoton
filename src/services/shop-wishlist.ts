const WISHLIST_KEY = "pivoton:shop-wishlist";

type WishlistStore = Record<string, string[]>;

function readStore(): WishlistStore {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(WISHLIST_KEY);
    return raw ? (JSON.parse(raw) as WishlistStore) : {};
  } catch {
    return {};
  }
}

function writeStore(store: WishlistStore): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(store));
}

function accountKey(userId: string | null | undefined): string {
  return userId?.trim() ? userId : "guest";
}

export function readWishlistSkus(userId: string | null | undefined): string[] {
  const store = readStore();
  return store[accountKey(userId)] ?? [];
}

export function saveWishlistSkus(userId: string | null | undefined, skus: string[]): void {
  const store = readStore();
  store[accountKey(userId)] = [...new Set(skus)];
  writeStore(store);
}

export function toggleWishlistSku(
  userId: string | null | undefined,
  sku: string,
): { skus: string[]; added: boolean } {
  const current = readWishlistSkus(userId);
  const exists = current.includes(sku);
  const skus = exists ? current.filter((s) => s !== sku) : [...current, sku];
  saveWishlistSkus(userId, skus);
  return { skus, added: !exists };
}

export function removeWishlistSku(userId: string | null | undefined, sku: string): string[] {
  const skus = readWishlistSkus(userId).filter((s) => s !== sku);
  saveWishlistSkus(userId, skus);
  return skus;
}
