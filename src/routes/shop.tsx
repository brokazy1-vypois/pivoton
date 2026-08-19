import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, ExternalLink, History, Nfc } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CheckoutModal } from "@/components/shop/CheckoutModal";
import { OrderHistoryPanel } from "@/components/shop/OrderHistoryPanel";
import { OrderTrackingModal } from "@/components/shop/OrderTrackingModal";
import { ProductCatalogGrid } from "@/components/shop/ProductCatalogGrid";
import {
  decrementInventoryItem,
  ErpApiError,
  fetchErpInventory,
  getErpApiKey,
  placeErpOrder,
} from "@/lib/pivoton-erp";
import { useAuth } from "@/context/AuthContext";
import { useUserBalance } from "@/context/UserBalanceContext";
import { deductForPurchase, refundPurchase } from "@/services/user-balances";
import { createSupabaseOrder } from "@/services/supabase-orders";
import {
  buildOrderLineItem,
  listShopOrders,
  saveLocalOrder,
} from "@/services/shop-orders";
import type { ErpInventoryItem, ErpInventoryResult, PaymentMethod, ShippingInfo, ShopOrder } from "@/types/erp";

type ShopTab = "shopping" | "order-history" | "gateways" | "pos";

export const Route = createFileRoute("/shop")({
  validateSearch: (search: Record<string, unknown>): { tab: ShopTab } => {
    const tab = search.tab;
    if (tab === "order-history" || tab === "history") return { tab: "order-history" };
    if (tab === "gateways" || tab === "pos") return { tab };
    return { tab: "shopping" };
  },
  head: () => ({
    meta: [
      { title: "Affiliation Marketplace — Pivoton Gateways & Partner Spending" },
      {
        name: "description",
        content:
          "Trade through affiliated certified brokerage gateways and spend inside Pivoton across ecommerce, delivery, edtech, auto and real estate partners — plus POS and NFC payments.",
      },
      { property: "og:title", content: "Pivoton Affiliation Marketplace" },
      {
        property: "og:description",
        content: "Aggregated brokerage gateways, partner shopping with provider tags, and POS/NFC spending.",
      },
    ],
  }),
  component: Shop,
});

const gateways = [
  { name: "Meridian Securities", markets: "US, EU equities", fee: "0.05% / order" },
  { name: "Nordvik Trade", markets: "ETFs, index futures", fee: "$0.99 flat" },
  { name: "Kaisen Brokerage", markets: "APAC equities", fee: "0.08% / order" },
  { name: "Atlas Global", markets: "FX, commodities", fee: "Spread only" },
];

function Shop() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, openAuthModal } = useAuth();
  const { balance, refreshBalance } = useUserBalance();
  const { tab } = Route.useSearch();
  const [activeTab, setActiveTab] = useState<ShopTab>(tab);
  const [checkoutProduct, setCheckoutProduct] = useState<ErpInventoryItem | null>(null);
  const [trackingOrder, setTrackingOrder] = useState<ShopOrder | null>(null);

  useEffect(() => {
    setActiveTab(tab);
  }, [tab]);

  const inventoryQuery = useQuery({
    queryKey: ["erp-inventory"],
    queryFn: fetchErpInventory,
    staleTime: 30_000,
    refetchInterval: activeTab === "shopping" ? 60_000 : false,
  });

  const ordersQuery = useQuery({
    queryKey: ["shop-orders", user?.id],
    queryFn: () => listShopOrders(user?.id),
    enabled: activeTab === "order-history" && Boolean(user?.id),
    refetchInterval: activeTab === "order-history" ? 15_000 : false,
  });

  const warnedRef = useRef(false);

  useEffect(() => {
    if (inventoryQuery.data?.warning && !warnedRef.current) {
      warnedRef.current = true;
      toast.message("Catalog sync notice", {
        description: inventoryQuery.data.warning,
      });
    }
  }, [inventoryQuery.data?.warning]);

  const handleConfirmCheckout = useCallback(
    async (input: {
      shipping_info: ShippingInfo;
      payment_method: PaymentMethod;
      total_amount: number;
    }) => {
      if (!checkoutProduct) return;

      if (!user) {
        openAuthModal("Sign in to complete your purchase");
        throw new Error("Authentication required");
      }

      const usesBalance =
        input.payment_method === "credit" || input.payment_method === "pivoton_balance";

      if (usesBalance) {
        const available = balance?.available_balance ?? 0;
        if (available < input.total_amount) {
          toast.error("Insufficient available balance", {
            description: `You have ${available.toFixed(2)} available on your credit line.`,
          });
          throw new Error("Insufficient balance");
        }
      }

      const lineItem = buildOrderLineItem(checkoutProduct);
      let balanceDeducted = false;

      try {
        if (usesBalance) {
          await deductForPurchase(user.id, input.total_amount);
          balanceDeducted = true;
          await refreshBalance();
        }

        const response = await placeErpOrder({
          pivoton_sku: checkoutProduct.pivoton_sku,
          quantity: 1,
          total_price: input.total_amount,
          shipping_info: input.shipping_info,
          payment_method: input.payment_method,
        });

        saveLocalOrder({
          response,
          items: [lineItem],
          shipping_info: input.shipping_info,
          total_amount: input.total_amount,
          payment_method: input.payment_method,
        });

        await createSupabaseOrder({
          user_id: user.id,
          erp_order_id: response.order_id,
          pivoton_sku: checkoutProduct.pivoton_sku,
          product_name: checkoutProduct.title,
          product_image: checkoutProduct.image_url,
          total_price: input.total_amount,
          payment_method:
            input.payment_method === "credit" ? "Credit line" : input.payment_method,
          status: response.status ?? "PROCESSING",
          tracking_number: response.tracking_number,
          shipping_info: input.shipping_info,
        });

        queryClient.setQueryData<ErpInventoryResult>(["erp-inventory"], (current) => {
          if (!current) return current;
          return {
            ...current,
            items: decrementInventoryItem(current.items, checkoutProduct.pivoton_sku),
          };
        });

        await queryClient.invalidateQueries({ queryKey: ["shop-orders", user.id] });

        if (response.fromFallback) {
          toast.success(`Order #${response.order_id} placed`, {
            description: "Tracking locally while Affiliate ERP sync completes.",
          });
        } else {
          toast.success(`Order #${response.order_id} placed successfully!`);
        }
        setCheckoutProduct(null);
        setActiveTab("order-history");
        navigate({ to: "/shop", search: { tab: "order-history" }, replace: true });
      } catch (error) {
        if (balanceDeducted) {
          await refundPurchase(user.id, input.total_amount);
          await refreshBalance();
        }
        const message =
          error instanceof ErpApiError
            ? error.message
            : error instanceof Error
              ? error.message
              : "Could not place order. Check your connection and try again.";
        toast.error(message.includes("NetworkError") ? "Could not reach order service. Please try again." : message);
        throw error;
      }
    },
    [balance?.available_balance, checkoutProduct, navigate, openAuthModal, queryClient, refreshBalance, user],
  );

  const apiKeyConfigured = Boolean(getErpApiKey());

  return (
    <div className="mx-auto max-w-7xl px-5 py-16">
      <h1 className="text-4xl font-semibold sm:text-5xl">Affiliation marketplace</h1>
      <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted-foreground">
        Pivoton is not an exchange. We aggregate certified brokerage gateways and partner merchants
        so your capital, your spending and your loan all live in one place.
      </p>

      {!apiKeyConfigured && (
        <div className="mt-6 flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Set <code className="text-xs">VITE_PIVOTON_ERP_API_KEY</code> in{" "}
            <code className="text-xs">.env.local</code> to sync live inventory and orders from
            Pivoton Affiliate ERP.
          </p>
        </div>
      )}

      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          const nextTab = value as ShopTab;
          setActiveTab(nextTab);
          navigate({ to: "/shop", search: { tab: nextTab }, replace: true });
        }}
        className="mt-12"
      >
        <TabsList className="flex h-auto flex-wrap gap-1">
          <TabsTrigger value="shopping">Shopping</TabsTrigger>
          <TabsTrigger value="order-history" className="gap-1.5">
            <History className="h-3.5 w-3.5" />
            Order history
          </TabsTrigger>
          <TabsTrigger value="gateways">Trading gateways</TabsTrigger>
          <TabsTrigger value="pos">POS & NFC</TabsTrigger>
        </TabsList>

        <TabsContent value="shopping">
          <ProductCatalogGrid
            items={inventoryQuery.data?.items ?? []}
            loading={inventoryQuery.isLoading}
            onCheckout={setCheckoutProduct}
          />
        </TabsContent>

        <TabsContent value="order-history">
          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Live fulfillment status polled from Pivoton Affiliate ERP every 15 seconds.
            </p>
            <Button asChild variant="outline" size="sm">
              <Link to="/shop/history">Full history view</Link>
            </Button>
          </div>
          <OrderHistoryPanel
            orders={ordersQuery.data ?? []}
            loading={ordersQuery.isLoading}
            onTrackOrder={setTrackingOrder}
          />
        </TabsContent>

        <TabsContent value="gateways" className="mt-8 grid gap-6 sm:grid-cols-2">
          {gateways.map((g) => (
            <div key={g.name} className="panel flex items-center justify-between gap-4 p-7">
              <div>
                <h2 className="text-base font-semibold">{g.name}</h2>
                <p className="mt-1 text-xs text-muted-foreground">{g.markets}</p>
                <p className="mt-3 text-xs text-primary">{g.fee}</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => toast("Gateway linking coming soon")}>
                Connect <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="pos" className="mt-8">
          <div className="panel max-w-3xl p-8">
            <Nfc className="h-6 w-6 text-primary" />
            <h2 className="mt-5 text-xl font-semibold">Spend your Pivoton loan offline</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Tap-to-pay at any NFC terminal or swipe at POS using your Pivoton virtual card. Every
              offline transaction is categorised in your loan management view so you always know how
              much of your credit line is spent versus invested.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-muted-foreground">
              <li>· Interchange share on each merchant settlement</li>
              <li>· Partner rebates on categorised spending</li>
              <li>· Optional instalment conversion fee at checkout</li>
            </ul>
            <Button className="mt-8" onClick={() => toast("Virtual card issuance coming soon")}>
              Request virtual card
            </Button>
          </div>
        </TabsContent>
      </Tabs>

      <CheckoutModal
        product={checkoutProduct}
        open={Boolean(checkoutProduct)}
        onOpenChange={(open) => !open && setCheckoutProduct(null)}
        onConfirm={handleConfirmCheckout}
        availableBalance={balance?.available_balance}
      />

      <OrderTrackingModal
        order={trackingOrder}
        open={Boolean(trackingOrder)}
        onOpenChange={(open) => !open && setTrackingOrder(null)}
      />
    </div>
  );
}
