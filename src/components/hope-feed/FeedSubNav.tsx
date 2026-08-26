import { MapPin, Newspaper } from "lucide-react";
import { cn } from "@/lib/utils";

export type FeedViewTab = "feed" | "contact-search";

interface FeedSubNavProps {
  activeTab: FeedViewTab;
  onTabChange: (tab: FeedViewTab) => void;
}

const TABS: Array<{ id: FeedViewTab; label: string; icon: typeof Newspaper }> = [
  { id: "feed", label: "Feed", icon: Newspaper },
  { id: "contact-search", label: "Contact Search", icon: MapPin },
];

export function FeedSubNav({ activeTab, onTabChange }: FeedSubNavProps) {
  return (
    <div className="mb-6 inline-flex rounded-full border border-slate-800 bg-[#0F172A] p-1">
      {TABS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => onTabChange(id)}
          className={cn(
            "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm transition-colors",
            activeTab === id
              ? "bg-[#1E293B] text-white shadow-sm"
              : "text-slate-400 hover:text-slate-200",
          )}
        >
          <Icon className="h-3.5 w-3.5" />
          {label}
        </button>
      ))}
    </div>
  );
}
