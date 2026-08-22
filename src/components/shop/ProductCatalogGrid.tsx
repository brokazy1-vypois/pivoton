import { useState } from "react";
import { CreditCard, Loader2, Store } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatUsd } from "@/lib/pivoton-erp";
import type { ErpInventoryItem } from "@/types/erp";

interface ProductCatalogGridProps {
  items: ErpInventoryItem[];
  loading?: boolean;
  onViewProduct: (item: ErpInventoryItem) => void;
  onCheckout: (item: ErpInventoryItem) => void;
}

function ProductCard({
  item,
  onViewProduct,
  onCheckout,
}: {
  item: ErpInventoryItem;
  onViewProduct: (item: ErpInventoryItem) => void;
  onCheckout: (item: ErpInventoryItem) => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const inStock = item.warehouse_stock > 0;
  const showImage = Boolean(item.image_url) && !imageFailed;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onViewProduct(item)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onViewProduct(item);
        }
      }}
      className="panel cursor-pointer overflow-hidden transition-shadow hover:ring-1 hover:ring-primary/25"
    >
      <div className="relative flex h-40 items-center justify-center overflow-hidden bg-surface-2">
        {showImage ? (
          <img
            src={item.image_url!}
            alt={item.title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <Store className="h-7 w-7 text-muted-foreground" />
        )}
        <Badge className="absolute top-3 left-3 bg-gold text-gold-foreground hover:bg-gold">
          {item.category}
        </Badge>
        {!inStock && (
          <Badge variant="secondary" className="absolute top-3 right-3 bg-bear/20 text-bear">
            Out of stock
          </Badge>
        )}
      </div>
      <div className="p-6">
        <h2 className="line-clamp-2 text-sm font-medium">{item.title}</h2>
        <p className="mt-1 text-[11px] text-muted-foreground">
          {inStock ? `${item.warehouse_stock} in warehouse` : "Unavailable in warehouse"}
        </p>
        <div className="mt-3 flex items-center justify-between">
          <span className="font-display text-lg font-semibold">{formatUsd(item.unit_price)}</span>
          <span className="text-xs text-primary">{item.cashback_percent}% back</span>
        </div>
        <Button
          className="mt-5 w-full"
          variant={inStock ? "secondary" : "outline"}
          size="sm"
          disabled={!inStock}
          onClick={(event) => {
            event.stopPropagation();
            onCheckout(item);
          }}
        >
          <CreditCard className="mr-1.5 h-3.5 w-3.5" />
          {inStock ? "Pay with Pivoton" : "Out of stock"}
        </Button>
      </div>
    </div>
  );
}

export function ProductCatalogGrid({
  items,
  loading,
  onViewProduct,
  onCheckout,
}: ProductCatalogGridProps) {
  if (loading) {
    return (
      <div className="mt-8 flex min-h-48 items-center justify-center text-sm text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Syncing partner catalog from Pivoton ERP…
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="panel mt-8 p-8 text-center text-sm text-muted-foreground">
        No partner items are available right now. Try again shortly.
      </div>
    );
  }

  return (
    <div className="mt-8">
      <p className="mb-4 text-sm text-muted-foreground">
        {items.length} SKUs synced from Affiliate ERP
      </p>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {items.map((item) => (
          <ProductCard
            key={item.pivoton_sku}
            item={item}
            onViewProduct={onViewProduct}
            onCheckout={onCheckout}
          />
        ))}
      </div>
    </div>
  );
}
