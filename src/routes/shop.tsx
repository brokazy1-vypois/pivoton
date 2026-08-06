import { createFileRoute } from "@tanstack/react-router";
import { Nfc, CreditCard, ExternalLink, Store } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/shop")({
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

const items = [
  { name: "Noise-cancelling headphones", provider: "Ecommerce", price: "$249", cashback: "3%" },
  { name: "Weekly grocery delivery", provider: "Delivery", price: "$68", cashback: "5%" },
  { name: "CFA Level I prep course", provider: "Edtech", price: "$399", cashback: "8%" },
  { name: "EV weekend rental", provider: "Car", price: "$180", cashback: "4%" },
  { name: "Downtown studio — 12mo lease", provider: "Real estate", price: "$1,450 / mo", cashback: "1%" },
  { name: "Standing desk, oak top", provider: "Ecommerce", price: "$520", cashback: "3%" },
];

function Shop() {
  return (
    <div className="mx-auto max-w-7xl px-5 py-16">
      <h1 className="text-4xl font-semibold sm:text-5xl">Affiliation marketplace</h1>
      <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted-foreground">
        Pivoton is not an exchange. We aggregate certified brokerage gateways and partner merchants
        so your capital, your spending and your loan all live in one place.
      </p>

      <Tabs defaultValue="shopping" className="mt-12">
        <TabsList>
          <TabsTrigger value="shopping">Shopping</TabsTrigger>
          <TabsTrigger value="gateways">Trading gateways</TabsTrigger>
          <TabsTrigger value="pos">POS & NFC</TabsTrigger>
        </TabsList>

        <TabsContent value="shopping" className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div key={item.name} className="panel overflow-hidden">
              <div className="relative flex h-36 items-center justify-center bg-surface-2">
                <Store className="h-7 w-7 text-muted-foreground" />
                <Badge className="absolute top-3 left-3 bg-gold text-gold-foreground hover:bg-gold">
                  {item.provider}
                </Badge>
              </div>
              <div className="p-6">
                <h2 className="text-sm font-medium">{item.name}</h2>
                <div className="mt-3 flex items-center justify-between">
                  <span className="font-display text-lg font-semibold">{item.price}</span>
                  <span className="text-xs text-primary">{item.cashback} back</span>
                </div>
                <Button
                  className="mt-5 w-full"
                  variant="secondary"
                  size="sm"
                  onClick={() => toast("Card checkout coming soon")}
                >
                  <CreditCard className="mr-1.5 h-3.5 w-3.5" /> Pay with Pivoton
                </Button>
              </div>
            </div>
          ))}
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
    </div>
  );
}
