import { createFileRoute, Link } from "@tanstack/react-router";
import { Wand2 } from "lucide-react";
import { useState } from "react";
import { IdeationStudio } from "@/components/ideation/IdeationStudio";
import { Badge } from "@/components/ui/badge";
import { DashboardAnalyticsToolbar } from "@/components/dashboard/DashboardAnalyticsToolbar";
import { DashboardExportCenter } from "@/components/dashboard/DashboardExportCenter";
import { DashboardInvestingAnalytics } from "@/components/dashboard/DashboardInvestingAnalytics";
import { DashboardOverviewPanel } from "@/components/dashboard/DashboardOverviewPanel";
import { DashboardSpendingAnalytics } from "@/components/dashboard/DashboardSpendingAnalytics";
import type { DashboardDateRange } from "@/data/dashboard-analytics";
import { cn } from "@/lib/utils";

type DashboardView =
  | "overview"
  | "spending"
  | "investing"
  | "export"
  | "ideation";

const ANALYTICS_VIEWS: { view: Exclude<DashboardView, "ideation">; label: string }[] = [
  { view: "overview", label: "Overview" },
  { view: "spending", label: "Spending analytics" },
  { view: "investing", label: "Investing performance" },
  { view: "export", label: "Export center" },
];

function parseView(raw: unknown): DashboardView {
  if (raw === "ideation") return "ideation";
  if (raw === "spending") return "spending";
  if (raw === "investing") return "investing";
  if (raw === "export") return "export";
  return "overview";
}

export const Route = createFileRoute("/dashboard")({
  validateSearch: (search: Record<string, unknown>): { view: DashboardView } => ({
    view: parseView(search.view),
  }),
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

function DashboardAnalyticsContent({
  view,
  dateRange,
}: {
  view: Exclude<DashboardView, "ideation">;
  dateRange: DashboardDateRange;
}) {
  switch (view) {
    case "spending":
      return <DashboardSpendingAnalytics dateRange={dateRange} />;
    case "investing":
      return <DashboardInvestingAnalytics dateRange={dateRange} />;
    case "export":
      return <DashboardExportCenter dateRange={dateRange} />;
    default:
      return <DashboardOverviewPanel />;
  }
}

function Dashboard() {
  const { view } = Route.useSearch();
  const [dateRange, setDateRange] = useState<DashboardDateRange>("ytd");
  const isIdeation = view === "ideation";

  return (
    <div className="mx-auto max-w-7xl px-5 py-16">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-4xl font-semibold sm:text-5xl">Working dashboard</h1>
        <Badge className="bg-gold text-gold-foreground hover:bg-gold">Premium</Badge>
      </div>

      <div className="mt-8 inline-flex rounded-full border border-slate-700 bg-[#0f172a] p-1">
        <Link
          to="/dashboard"
          search={{ view: "overview" }}
          className={cn(
            "rounded-full px-4 py-1.5 text-sm transition-colors",
            !isIdeation
              ? "bg-[#1e293b] text-slate-100 shadow-sm"
              : "text-slate-400 hover:text-slate-200",
          )}
        >
          Analytics
        </Link>
        <Link
          to="/dashboard"
          search={{ view: "ideation" }}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm transition-colors",
            isIdeation
              ? "bg-[#1e293b] text-slate-100 shadow-sm"
              : "text-slate-400 hover:text-slate-200",
          )}
        >
          <Wand2 className="h-3.5 w-3.5" />
          Ideation
        </Link>
      </div>

      {!isIdeation ? (
        <>
          <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1 rounded-lg border border-slate-700/80 bg-[#0f172a] p-1">
              {ANALYTICS_VIEWS.map(({ view: tabView, label }) => (
                <Link
                  key={tabView}
                  to="/dashboard"
                  search={{ view: tabView }}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm",
                    view === tabView
                      ? "bg-[#1e293b] text-slate-100"
                      : "text-slate-400 hover:text-slate-200",
                  )}
                >
                  {label}
                </Link>
              ))}
            </div>
            <DashboardAnalyticsToolbar dateRange={dateRange} onDateRangeChange={setDateRange} />
          </div>

          <div className="mt-8">
            <DashboardAnalyticsContent
              view={view === "ideation" ? "overview" : view}
              dateRange={dateRange}
            />
          </div>
        </>
      ) : (
        <div className="mt-8 overflow-hidden rounded-2xl border border-slate-700/60 bg-[#0f172a] p-4 sm:p-6">
          <IdeationStudio viewport="dashboard" />
        </div>
      )}
    </div>
  );
}
