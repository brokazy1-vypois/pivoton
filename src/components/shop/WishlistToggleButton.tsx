import { Heart } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useShopWishlist } from "@/context/ShopWishlistContext";
import { cn } from "@/lib/utils";

interface WishlistToggleButtonProps {
  sku: string;
  productTitle?: string;
  variant?: "icon" | "full";
  className?: string;
  onToggled?: (added: boolean) => void;
}

export function WishlistToggleButton({
  sku,
  productTitle,
  variant = "full",
  className,
  onToggled,
}: WishlistToggleButtonProps) {
  const { isWishlisted, toggleWishlist } = useShopWishlist();
  const saved = isWishlisted(sku);

  const handleClick = (event: React.MouseEvent) => {
    event.stopPropagation();
    const added = toggleWishlist(sku);
    onToggled?.(added);
    if (productTitle) {
      toast.success(added ? "Added to wishlist" : "Removed from wishlist", {
        description: productTitle,
      });
    }
  };

  if (variant === "icon") {
    return (
      <Button
        type="button"
        size="icon"
        variant="secondary"
        className={cn(
          "h-8 w-8 shrink-0 border border-border/60 bg-surface-2/80",
          saved && "border-rose-500/40 bg-rose-500/15 text-rose-400 hover:bg-rose-500/20",
          className,
        )}
        aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
        aria-pressed={saved}
        onClick={handleClick}
      >
        <Heart className={cn("h-4 w-4", saved && "fill-current")} />
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={cn(
        "gap-1.5",
        saved && "border-rose-500/35 text-rose-300 hover:bg-rose-500/10",
        className,
      )}
      aria-pressed={saved}
      onClick={handleClick}
    >
      <Heart className={cn("h-4 w-4", saved && "fill-current text-rose-400")} />
      {saved ? "Saved to wishlist" : "Add to wishlist"}
    </Button>
  );
}
