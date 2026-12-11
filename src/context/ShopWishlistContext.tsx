import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "@/context/AuthContext";
import {
  readWishlistSkus,
  removeWishlistSku,
  toggleWishlistSku,
} from "@/services/shop-wishlist";

interface ShopWishlistContextValue {
  skus: string[];
  isWishlisted: (sku: string) => boolean;
  toggleWishlist: (sku: string) => boolean;
  removeFromWishlist: (sku: string) => void;
}

const ShopWishlistContext = createContext<ShopWishlistContextValue | null>(null);

export function ShopWishlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [skus, setSkus] = useState<string[]>(() => readWishlistSkus(user?.id));

  useEffect(() => {
    setSkus(readWishlistSkus(user?.id));
  }, [user?.id]);

  const isWishlisted = useCallback((sku: string) => skus.includes(sku), [skus]);

  const toggleWishlist = useCallback(
    (sku: string) => {
      const result = toggleWishlistSku(user?.id, sku);
      setSkus(result.skus);
      return result.added;
    },
    [user?.id],
  );

  const removeFromWishlist = useCallback(
    (sku: string) => {
      setSkus(removeWishlistSku(user?.id, sku));
    },
    [user?.id],
  );

  const value = useMemo(
    () => ({ skus, isWishlisted, toggleWishlist, removeFromWishlist }),
    [skus, isWishlisted, toggleWishlist, removeFromWishlist],
  );

  return <ShopWishlistContext.Provider value={value}>{children}</ShopWishlistContext.Provider>;
}

export function useShopWishlist(): ShopWishlistContextValue {
  const ctx = useContext(ShopWishlistContext);
  if (!ctx) {
    throw new Error("useShopWishlist must be used within ShopWishlistProvider");
  }
  return ctx;
}

/** Safe outside `/shop` — returns null when `ShopWishlistProvider` is not mounted. */
export function useOptionalShopWishlist(): ShopWishlistContextValue | null {
  return useContext(ShopWishlistContext);
}
