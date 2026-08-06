import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Heart, MessageCircle, Phone, Send, Sparkle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/feed")({
  head: () => ({
    meta: [
      { title: "Social Hope Feed — Pivoton Timeline" },
      {
        name: "description",
        content:
          "Post what you hope for and watch the thread branch. Pivoton renders every conversation as a tree diagram so long discussions stay readable.",
      },
      { property: "og:title", content: "Pivoton Social Hope Feed" },
      {
        property: "og:description",
        content: "Hope posts with tree-diagram comment threads, profiles, messaging and calling.",
      },
    ],
  }),
  component: Feed,
});

type Node = {
  id: string;
  author: string;
  role?: string;
  text: string;
  time: string;
  children?: Node[];
};

const posts: Node[] = [
  {
    id: "p1",
    author: "Amelia Roux",
    role: "Premium",
    time: "2h",
    text: "I hope to fund my mother's clinic bill by the end of this quarter without touching the emergency fund.",
    children: [
      {
        id: "p1c1",
        author: "Daniel Okafor",
        role: "Series 65",
        time: "1h",
        text: "Keep it in covered allocations only. A guaranteed ETF ladder caps your downside at the 3% loss fee.",
        children: [
          {
            id: "p1c1a",
            author: "Amelia Roux",
            time: "58m",
            text: "That's the plan — three tranches, none above 20% of the wallet.",
            children: [
              {
                id: "p1c1a1",
                author: "Hana Ito",
                role: "Series 63",
                time: "40m",
                text: "Stagger the third tranche past the earnings window.",
              },
            ],
          },
          { id: "p1c1b", author: "Tomas Berg", time: "35m", text: "Same ladder worked for me last cycle." },
        ],
      },
      {
        id: "p1c2",
        author: "Priya Nadar",
        time: "44m",
        text: "I hope this works out for you. Following the thread.",
      },
    ],
  },
  {
    id: "p2",
    author: "Marisol Vega",
    role: "Series 7",
    time: "5h",
    text: "I want every retail investor in this room to finish the year with their capital intact — growth is the second goal.",
    children: [
      {
        id: "p2c1",
        author: "Kwame Asante",
        time: "4h",
        text: "This is why I moved my whole allocation here.",
        children: [{ id: "p2c1a", author: "Marisol Vega", time: "3h", text: "Protect first, compound after." }],
      },
    ],
  },
];

function Feed() {
  const [draft, setDraft] = useState("");

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-[1fr_280px]">
      <div>
        <h1 className="text-4xl font-semibold sm:text-5xl">Hope feed</h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
          Every post begins with an intention — "I want", "I hope". Replies branch off the trunk so
          the whole conversation reads like a diagram, not a wall.
        </p>

        <div className="panel mt-10 p-6">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="I hope…"
            className="min-h-24 resize-none border-0 bg-transparent p-0 shadow-none focus-visible:ring-0"
          />
          <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => toast("AI composer is a Premium feature")}
            >
              <Sparkle className="mr-1.5 h-3.5 w-3.5" /> Compose with AI
            </Button>
            <Button
              size="sm"
              disabled={!draft.trim()}
              onClick={() => {
                setDraft("");
                toast("Hope posted to your timeline");
              }}
            >
              <Send className="mr-1.5 h-3.5 w-3.5" /> Post
            </Button>
          </div>
        </div>

        <div className="mt-10 space-y-10">
          {posts.map((post) => (
            <article key={post.id} className="panel p-7">
              <PostHead node={post} />
              <p className="mt-4 text-[15px] leading-relaxed">{post.text}</p>
              <div className="mt-5 flex gap-1">
                <Button variant="ghost" size="sm" className="text-muted-foreground">
                  <Heart className="mr-1.5 h-3.5 w-3.5" /> 128
                </Button>
                <Button variant="ghost" size="sm" className="text-muted-foreground">
                  <MessageCircle className="mr-1.5 h-3.5 w-3.5" /> Reply
                </Button>
              </div>

              {post.children && (
                <div className="mt-6 border-t border-border pt-6">
                  <Branch nodes={post.children} />
                </div>
              )}
            </article>
          ))}
        </div>
      </div>

      <aside className="space-y-6">
        <div className="panel p-6">
          <h2 className="text-sm font-semibold">Amelia Roux</h2>
          <p className="mt-1 text-xs text-muted-foreground">Premium investor · 42 hopes logged</p>
          <div className="mt-5 grid gap-2">
            <Button variant="secondary" size="sm" onClick={() => toast("Messaging coming soon")}>
              <MessageCircle className="mr-1.5 h-3.5 w-3.5" /> Message
            </Button>
            <Button variant="secondary" size="sm" onClick={() => toast("Calling coming soon")}>
              <Phone className="mr-1.5 h-3.5 w-3.5" /> Call
            </Button>
          </div>
        </div>
        <div className="panel p-6">
          <h2 className="text-sm font-semibold">Past hopes</h2>
          <ul className="mt-4 space-y-3 text-xs leading-relaxed text-muted-foreground">
            <li>I hope to close the year above break-even. · fulfilled</li>
            <li>I want to learn options hedging properly. · in progress</li>
            <li>I hope to fund a second income stream. · in progress</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}

function PostHead({ node }: { node: Node }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-xs font-semibold">
        {node.author
          .split(" ")
          .map((n) => n[0])
          .join("")}
      </span>
      <div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{node.author}</span>
          {node.role && (
            <Badge variant="secondary" className="text-[10px]">
              {node.role}
            </Badge>
          )}
        </div>
        <span className="text-[11px] text-muted-foreground">{node.time} ago</span>
      </div>
    </div>
  );
}

function Branch({ nodes }: { nodes: Node[] }) {
  return (
    <ul className="relative space-y-5 pl-6">
      {/* trunk line */}
      <span className="absolute top-0 bottom-4 left-0 w-px bg-border" aria-hidden />
      {nodes.map((node, i) => (
        <li key={node.id} className="relative">
          {/* elbow connector */}
          <span
            className="absolute top-4 -left-6 h-px w-6 bg-border"
            aria-hidden
          />
          {i === nodes.length - 1 && (
            <span className="absolute top-4 -left-6 bottom-[-1.25rem] w-px bg-background" aria-hidden />
          )}
          <span
            className="absolute top-[13px] -left-[3px] h-1.5 w-1.5 rounded-full bg-primary"
            aria-hidden
          />
          <div className="rounded-lg border border-border bg-surface-2/60 p-4">
            <PostHead node={node} />
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{node.text}</p>
          </div>
          {node.children && (
            <div className="mt-5">
              <Branch nodes={node.children} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
