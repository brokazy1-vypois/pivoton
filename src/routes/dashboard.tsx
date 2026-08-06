import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Send, Sparkle, TrendingDown, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "AI Working Dashboard — Pivoton Premium" },
      {
        name: "description",
        content:
          "Premium analytics: broker recommendation tracking, portfolio protection status, and an AI finance agent that answers questions and drafts your write-ups.",
      },
      { property: "og:title", content: "Pivoton AI Working Dashboard" },
      {
        property: "og:description",
        content: "Track broker calls, monitor guaranteed positions and consult the AI finance agent.",
      },
    ],
  }),
  component: Dashboard,
});

const positions = [
  { name: "Guaranteed ETF ladder A", value: "$8,420", change: "+4.2%", up: true, covered: true },
  { name: "Semiconductor rumor RM-4471", value: "$3,100", change: "+1.8%", up: true, covered: true },
  { name: "Regional banking swing", value: "$1,240", change: "-2.1%", up: false, covered: false },
];

const calls = [
  { broker: "Marisol Vega", room: "Pre-open Momentum", result: "+6.4%", up: true, date: "Mar 12" },
  { broker: "Daniel Okafor", room: "Hedged ETF Rotations", result: "+2.1%", up: true, date: "Mar 11" },
  { broker: "Hana Ito", room: "Small Cap Rumor Desk", result: "-1.3%", up: false, date: "Mar 10" },
];

type ChatMessage = { role: "assistant" | "user"; text: string };

const seeded: ChatMessage[] = [
  {
    role: "assistant",
    text: "I can walk through valuation, hedging, tax treatment or any broker call in your rooms. What are we looking at?",
  },
];

function Dashboard() {
  const [messages, setMessages] = useState<ChatMessage[]>(seeded);
  const [input, setInput] = useState("");


  const send = () => {
    const q = input.trim();
    if (!q) return;
    setMessages((m) => [
      ...m,
      { role: "user" as const, text: q },
      {
        role: "assistant" as const,
        text: "The live AI finance agent isn't wired up in this preview yet — it will answer from market data, your tracked broker calls and the Q&A finance corpus.",
      },
    ]);
    setInput("");
  };

  return (
    <div className="mx-auto max-w-7xl px-5 py-16">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-4xl font-semibold sm:text-5xl">Working dashboard</h1>
        <Badge className="bg-gold text-gold-foreground hover:bg-gold">Premium</Badge>
      </div>

      <div className="mt-12 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6">
          <div className="panel p-7">
            <h2 className="text-sm font-semibold">Protection status</h2>
            <div className="mt-5 flex items-baseline gap-3">
              <span className="font-display text-3xl font-semibold">86%</span>
              <span className="text-xs text-muted-foreground">of portfolio in covered positions</span>
            </div>
            <Progress value={86} className="mt-4" />
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              Covered positions charge an insurance fee of up to 3% only when they close at a loss.
            </p>
          </div>

          <div className="panel p-7">
            <h2 className="text-sm font-semibold">Open positions</h2>
            <ul className="mt-5 divide-y divide-border">
              {positions.map((p) => (
                <li key={p.name} className="flex items-center gap-4 py-4">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{p.name}</div>
                    <div className="mt-0.5 text-[11px] text-muted-foreground">
                      {p.covered ? "Covered · max 3% loss fee" : "Uncovered"}
                    </div>
                  </div>
                  <span className="ml-auto text-sm">{p.value}</span>
                  <span
                    className={`flex w-16 justify-end gap-1 text-sm ${p.up ? "text-primary" : "text-destructive"}`}
                  >
                    {p.up ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                    {p.change}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="panel p-7">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Tracked broker calls</h2>
              <Button variant="ghost" size="sm">
                <Sparkle className="mr-1.5 h-3.5 w-3.5" /> Auto-compose report
              </Button>
            </div>
            <ul className="mt-5 divide-y divide-border">
              {calls.map((c) => (
                <li key={c.broker + c.date} className="flex items-center gap-4 py-4 text-sm">
                  <div>
                    <div className="font-medium">{c.broker}</div>
                    <div className="text-[11px] text-muted-foreground">{c.room}</div>
                  </div>
                  <span className="ml-auto text-xs text-muted-foreground">{c.date}</span>
                  <span className={`w-16 text-right ${c.up ? "text-primary" : "text-destructive"}`}>
                    {c.result}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="panel flex h-[640px] flex-col p-7">
          <h2 className="text-sm font-semibold">AI finance agent</h2>
          <div className="mt-5 flex-1 space-y-5 overflow-y-auto pr-1">
            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
                <p
                  className={
                    m.role === "user"
                      ? "max-w-[85%] rounded-lg bg-primary px-4 py-2.5 text-sm text-primary-foreground"
                      : "max-w-[95%] text-sm leading-relaxed text-muted-foreground"
                  }
                >
                  {m.text}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-5 flex gap-2 border-t border-border pt-5">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="Ask about a ticker, a call, or a hedge…"
            />
            <Button size="icon" onClick={send} aria-label="Send">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
