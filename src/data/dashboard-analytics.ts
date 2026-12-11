import { DASHBOARD_PORTFOLIO } from "@/data/dashboard-portfolio";

export type DashboardDateRange = "this-month" | "qtd" | "ytd" | "l12m" | "custom";

export const DASHBOARD_DATE_RANGE_LABELS: Record<DashboardDateRange, string> = {
  "this-month": "This month",
  qtd: "QTD",
  ytd: "YTD",
  l12m: "Last 12 months",
  custom: "Custom range",
};

export type SpendingCategorySlice = { category: string; amount: number; fill: string };

export type MonthlySpendYoY = {
  month: string;
  currentYear: number;
  previousYear: number;
};

export type MonthlyCashFlow = {
  month: string;
  inflow: number;
  outflow: number;
};

export type AllocationSlice = { name: string; value: number; fill: string };

export type PortfolioRoiPoint = {
  month: string;
  portfolio: number;
  benchmark: number;
};

export type BrokerReturnBar = {
  broker: string;
  returnPct: number;
  fill: string;
};

const SPENDING_CATEGORIES_BASE: SpendingCategorySlice[] = [
  { category: "Subscriptions", amount: 420, fill: "#10b981" },
  { category: "Trading fees", amount: 310, fill: "#06b6d4" },
  { category: "Operations", amount: 890, fill: "#f59e0b" },
  { category: "Personal", amount: 560, fill: "#64748b" },
];

const MONTHLY_SPEND_BASE: MonthlySpendYoY[] = [
  { month: "Jan", currentYear: 820, previousYear: 760 },
  { month: "Feb", currentYear: 910, previousYear: 790 },
  { month: "Mar", currentYear: 880, previousYear: 840 },
  { month: "Apr", currentYear: 940, previousYear: 870 },
  { month: "May", currentYear: 990, previousYear: 910 },
  { month: "Jun", currentYear: 1020, previousYear: 930 },
  { month: "Jul", currentYear: 1080, previousYear: 960 },
  { month: "Aug", currentYear: 1120, previousYear: 980 },
  { month: "Sep", currentYear: 1050, previousYear: 1010 },
  { month: "Oct", currentYear: 1180, previousYear: 1040 },
  { month: "Nov", currentYear: 1210, previousYear: 1090 },
  { month: "Dec", currentYear: 1280, previousYear: 1120 },
];

const CASH_FLOW_BASE: MonthlyCashFlow[] = [
  { month: "Jan", inflow: 4200, outflow: 2100 },
  { month: "Feb", inflow: 3800, outflow: 2400 },
  { month: "Mar", inflow: 5100, outflow: 2600 },
  { month: "Apr", inflow: 4600, outflow: 2800 },
  { month: "May", inflow: 5200, outflow: 2950 },
  { month: "Jun", inflow: 4900, outflow: 3100 },
];

const ALLOCATION_BASE: AllocationSlice[] = [
  { name: "ETF ladder", value: 8420, fill: "#10b981" },
  { name: "Semiconductor", value: 3100, fill: "#06b6d4" },
  { name: "Regional banking", value: 1240, fill: "#f59e0b" },
  { name: "Cash reserves", value: 2800, fill: "#64748b" },
];

const ROI_BASE: PortfolioRoiPoint[] = [
  { month: "Jan", portfolio: 0, benchmark: 0 },
  { month: "Feb", portfolio: 1.2, benchmark: 0.8 },
  { month: "Mar", portfolio: 2.4, benchmark: 1.5 },
  { month: "Apr", portfolio: 3.1, benchmark: 2.0 },
  { month: "May", portfolio: 4.5, benchmark: 2.6 },
  { month: "Jun", portfolio: 5.2, benchmark: 3.1 },
  { month: "Jul", portfolio: 6.8, benchmark: 3.8 },
  { month: "Aug", portfolio: 7.4, benchmark: 4.2 },
  { month: "Sep", portfolio: 8.1, benchmark: 4.6 },
  { month: "Oct", portfolio: 9.3, benchmark: 5.0 },
  { month: "Nov", portfolio: 10.2, benchmark: 5.4 },
  { month: "Dec", portfolio: 11.4, benchmark: 5.9 },
];

function rangeScale(range: DashboardDateRange): number {
  switch (range) {
    case "this-month":
      return 0.28;
    case "qtd":
      return 0.55;
    case "ytd":
      return 0.82;
    case "custom":
    case "l12m":
    default:
      return 1;
  }
}

function sliceMonths<T>(items: T[], range: DashboardDateRange): T[] {
  const scale = rangeScale(range);
  const count = Math.max(3, Math.round(items.length * scale));
  return items.slice(-count);
}

export function getSpendingAnalytics(range: DashboardDateRange) {
  const scale = rangeScale(range);
  return {
    categories: SPENDING_CATEGORIES_BASE.map((row) => ({
      ...row,
      amount: Math.round(row.amount * scale * 12),
    })),
    spendYoY: sliceMonths(MONTHLY_SPEND_BASE, range).map((row) => ({
      ...row,
      currentYear: Math.round(row.currentYear * scale),
      previousYear: Math.round(row.previousYear * scale),
    })),
    cashFlow: sliceMonths(CASH_FLOW_BASE, range).map((row) => ({
      ...row,
      inflow: Math.round(row.inflow * scale),
      outflow: Math.round(row.outflow * scale),
    })),
  };
}

export function getInvestingAnalytics(range: DashboardDateRange) {
  const scale = rangeScale(range);
  return {
    allocation: ALLOCATION_BASE.map((row) => ({
      ...row,
      value: Math.round(row.value * (0.85 + scale * 0.15)),
    })),
    roiYoY: sliceMonths(ROI_BASE, range).map((row) => ({
      month: row.month,
      portfolio: Number((row.portfolio * scale).toFixed(2)),
      benchmark: Number((row.benchmark * scale).toFixed(2)),
    })),
    brokerReturns: DASHBOARD_PORTFOLIO.brokerCalls.map((call) => {
      const numeric = Number.parseFloat(call.result.replace(/[^0-9.-]/g, ""));
      return {
        broker: call.broker,
        returnPct: Number.isFinite(numeric) ? numeric : 0,
        fill: call.up ? "#10b981" : "#ef4444",
      } satisfies BrokerReturnBar;
    }),
  };
}

export function buildDashboardCsvRows(range: DashboardDateRange): string[][] {
  const spending = getSpendingAnalytics(range);
  const investing = getInvestingAnalytics(range);
  const rows: string[][] = [
    ["Pivoton Dashboard Export", DASHBOARD_DATE_RANGE_LABELS[range]],
    [],
    ["Spending by category", "Amount USD"],
    ...spending.categories.map((c) => [c.category, String(c.amount)]),
    [],
    ["Month", "Spend current year", "Spend previous year"],
    ...spending.spendYoY.map((m) => [m.month, String(m.currentYear), String(m.previousYear)]),
    [],
    ["Month", "Cash inflow", "Cash outflow"],
    ...spending.cashFlow.map((m) => [m.month, String(m.inflow), String(m.outflow)]),
    [],
    ["Allocation", "Value USD"],
    ...investing.allocation.map((a) => [a.name, String(a.value)]),
    [],
    ["Month", "Portfolio ROI %", "Benchmark ROI %"],
    ...investing.roiYoY.map((m) => [m.month, String(m.portfolio), String(m.benchmark)]),
    [],
    ["Broker", "Return %"],
    ...investing.brokerReturns.map((b) => [b.broker, String(b.returnPct)]),
  ];
  return rows;
}
