import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Lock, Phone, TrendingUp, Upload, BadgeCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/brokers")({
  head: () => ({
    meta: [
      { title: "Brokers & Private Rooms — Pivoton Consultancy" },
      {
        name: "description",
        content:
          "Join chargeable private rooms from KYC-verified brokers holding SIE, Series 7, Series 63 or Series 65 licenses, and audit their recommendation history.",
      },
      { property: "og:title", content: "Pivoton Broker Rooms & Licensing" },
      {
        property: "og:description",
        content: "Chargeable VIP rooms, live consultancy calls, and license-verified broker profiles.",
      },
    ],
  }),
  component: Brokers,
});

const LICENSES = [
  "Securities Industry Essentials (SIE)",
  "General Securities Representative Qualification Examination (Series 7)",
  "Uniform Securities Agent State Law Examination (Series 63)",
  "Investment Adviser Representative (IAR – Series 65)",
];

const rooms = [
  {
    broker: "Marisol Vega",
    title: "Senior Equity Strategist",
    license: "Series 7",
    room: "Pre-open Momentum Desk",
    price: "$120 / cycle",
    members: 412,
    hit: "72%",
    calls: 318,
  },
  {
    broker: "Daniel Okafor",
    title: "Derivatives Adviser",
    license: "Series 65",
    room: "Hedged ETF Rotations",
    price: "$85 / cycle",
    members: 268,
    hit: "66%",
    calls: 197,
  },
  {
    broker: "Hana Ito",
    title: "Registered Representative",
    license: "Series 63",
    room: "Small Cap Rumor Desk",
    price: "$150 / cycle",
    members: 129,
    hit: "61%",
    calls: 144,
  },
];

function Brokers() {
  const [isBroker, setIsBroker] = useState(false);
  const [license, setLicense] = useState<string>("");

  return (
    <div className="mx-auto max-w-7xl px-5 py-16">
      <h1 className="text-4xl font-semibold sm:text-5xl">Broker consultancy</h1>
      <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
        Brokers configure as many chargeable private rooms as they like. Members receive VIP
        recommendations; premium members can track every call and dial the broker live during a
        trading session.
      </p>

      <Tabs defaultValue="rooms" className="mt-12">
        <TabsList>
          <TabsTrigger value="rooms">Private rooms</TabsTrigger>
          <TabsTrigger value="profile">Broker profile & KYC</TabsTrigger>
        </TabsList>

        <TabsContent value="rooms" className="mt-8 grid gap-6 lg:grid-cols-3">
          {rooms.map((r) => (
            <div key={r.room} className="panel flex flex-col p-7">
              <div className="flex items-center gap-2">
                <BadgeCheck className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium">{r.broker}</span>
                <Badge variant="secondary" className="ml-auto">
                  {r.license}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{r.title}</p>

              <h2 className="mt-6 text-lg font-semibold">{r.room}</h2>
              <div className="mt-5 grid grid-cols-3 gap-3 border-y border-border py-4 text-center">
                <Stat label="Hit rate" value={r.hit} />
                <Stat label="Calls logged" value={String(r.calls)} />
                <Stat label="Members" value={String(r.members)} />
              </div>

              <div className="mt-6 flex items-center justify-between">
                <span className="font-display text-xl font-semibold">{r.price}</span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => toast("Live consultancy is a Premium feature")}
                  >
                    <Phone className="h-4 w-4" />
                  </Button>
                  <Button size="sm" onClick={() => toast("Card checkout coming soon")}>
                    <Lock className="mr-1.5 h-3.5 w-3.5" /> Join room
                  </Button>
                </div>
              </div>
            </div>
          ))}

          <div className="panel col-span-full flex items-center gap-3 p-6 text-sm text-muted-foreground">
            <TrendingUp className="h-4 w-4 shrink-0 text-primary" />
            Premium members get an analytics view of every recommendation issued in rooms they join
            — entry, exit, drawdown and realised result.
          </div>
        </TabsContent>

        <TabsContent value="profile" className="mt-8">
          <div className="panel max-w-2xl space-y-6 p-8">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Display name</Label>
                <Input id="name" placeholder="Marisol Vega" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="title">Job title</Label>
                <Input id="title" placeholder="Senior Equity Strategist" />
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-lg border border-border p-4">
              <Checkbox
                id="is-broker"
                checked={isBroker}
                onCheckedChange={(v) => setIsBroker(v === true)}
              />
              <div>
                <Label htmlFor="is-broker" className="cursor-pointer">
                  I am a registered stock broker
                </Label>
                <p className="mt-1 text-xs text-muted-foreground">
                  Ticking this publishes your job title and verified license on your profile.
                </p>
              </div>
            </div>

            {isBroker && (
              <div className="space-y-4 border-l-2 border-primary/50 pl-5">
                <div className="space-y-2">
                  <Label>License type for KYC verification</Label>
                  <Select value={license} onValueChange={setLicense}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select your license" />
                    </SelectTrigger>
                    <SelectContent>
                      {LICENSES.map((l) => (
                        <SelectItem key={l} value={l}>
                          {l}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="license-file">Upload license document</Label>
                  <label
                    htmlFor="license-file"
                    className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-border px-4 py-6 text-sm text-muted-foreground hover:border-primary/60"
                  >
                    <Upload className="h-4 w-4" />
                    PDF, JPG or PNG — reviewed by the Pivoton compliance team
                  </label>
                  <Input id="license-file" type="file" className="hidden" />
                </div>
              </div>
            )}

            <Button onClick={() => toast("Profile saved", { description: "KYC review takes 1–2 business days." })}>
              Save profile
            </Button>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="font-display text-base font-semibold text-primary">{value}</div>
      <div className="mt-0.5 text-[11px] text-muted-foreground">{label}</div>
    </div>
  );
}
