import { useMemo } from "react";
import { CreditCard, HeartOff, Loader2, Store } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { WishlistToggleButton } from "@/components/shop/WishlistToggleButton";
import { useShopWishlist } from "@/context/ShopWishlistContext";
import { formatUsd } from "@/lib/pivoton-erp";
import { optimizeProductImageUrl } from "@/lib/product-image";
import type { ErpInventoryItem } from "@/types/erp";

interface WishlistPanelProps {
  catalog: ErpInventoryItem[];
  loading?: boolean;
  onViewProduct: (item: ErpInventoryItem) => void;
  onCheckout: (item: ErpInventoryItem) => void;
}

export function WishlistPanel({
  catalog,
  loading,
  onViewProduct,
  onCheckout,
}: WishlistPanelProps) {
  const { skus, removeFromWishlist } = useShopWishlist();

  const items = useMemo(() => {
    const bySku = new Map(catalog.map((item) => [item.pivoton_sku, item]));
    return skus
      .map((sku) => bySku.get(sku))
      .filter((item): item is ErpInventoryItem => Boolean(item));
  }, [catalog, skus]);

  const missingCount = skus.length - items.length;

  if (loading) {
    return (
      <div className="mt-8 flex min-h-48 items-center justify-center text-sm text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading your wishlist…
      </div>
    );
  }

  if (skus.length === 0) {
    return (
      <div className="panel mt-8 p-10 text-center">
        <HeartOff className="mx-auto h-8 w-8 text-muted-foreground" />
        <h2 className="mt-4 text-lg font-semibold">Your wishlist is empty</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Tap the heart on any product in Shopping to save it here.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-8">
      <p className="mb-4 text-sm text-muted-foreground">
        {items.length} saved {items.length === 1 ? "item" : "items"}
        {missingCount > 0 ? ` · ${missingCount} unavailable in current catalog sync` : ""}
      </p>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {items.map((item) => {
          const inStock = item.warehouse_stock > 0;
          const imageUrl = item.image_url ? optimizeProductImageUrl(item.image_url) : null;

          return (
            <div key={item.pivoton_sku} className="panel overflow-hidden">
              <button
                type="button"
                className="relative flex h-40 w-full items-center justify-center overflow-hidden bg-surface-2"
                onClick={() => onViewProduct(item)}
              >
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt=""
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <Store className="h-7 w-7 text-muted-foreground" />
                )}
                <Badge className="absolute top-3 left-3 bg-gold text-gold-foreground">{item.category}</Badge>
                <div className="absolute top-3 right-3">
                  <WishlistToggleButton sku={item.pivoton_sku} productTitle={item.title} variant="icon" />
                </div>
              </button>
              <div className="p-6">
                <h2 className="line-clamp-2 text-sm font-medium">{item.title}</h2>
                <div className="mt-3 flex items-center justify-between">
                  <span className="font-display text-lg font-semibold">{formatUsd(item.unit_price)}</span>
                  <span className="text-xs text-primary">{item.cashback_percent}% back</span>
                </div>
                <div className="mt-5 flex gap-2">
                  <Button
                    className="flex-1"
                    size="sm"
                    disabled={!inStock}
                    onClick={() => onCheckout(item)}
                  >
                    <CreditCard className="mr-1.5 h-3.5 w-3.5" />
                    Pay with Pivoton
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="shrink-0 text-muted-foreground"
                    onClick={() => removeFromWishlist(item.pivoton_sku)}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
