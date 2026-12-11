import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { getInvestingAnalytics, type DashboardDateRange } from "@/data/dashboard-analytics";

const investChartConfig = {
  portfolio: { label: "Portfolio ROI", color: "#10b981" },
  benchmark: { label: "S&P 500 benchmark", color: "#06b6d4" },
  returnPct: { label: "Return %", color: "#10b981" },
};

interface DashboardInvestingAnalyticsProps {
  dateRange: DashboardDateRange;
}

export function DashboardInvestingAnalytics({ dateRange }: DashboardInvestingAnalyticsProps) {
  const data = getInvestingAnalytics(dateRange);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="panel p-6">
        <h3 className="text-sm font-semibold">Portfolio allocation</h3>
        <p className="text-xs text-muted-foreground">ETFs, semis, banking, cash</p>
        <ChartContainer config={{}} className="mx-auto mt-4 h-[260px] max-w-sm">
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent nameKey="name" />} />
            <Pie
              data={data.allocation}
              dataKey="value"
              nameKey="name"
              innerRadius={52}
              outerRadius={86}
              paddingAngle={2}
            >
              {data.allocation.map((entry) => (
                <Cell key={entry.name} fill={entry.fill} />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
      </div>

      <div className="panel p-6">
        <h3 className="text-sm font-semibold">Cumulative ROI vs benchmark</h3>
        <p className="text-xs text-muted-foreground">Year-over-year performance</p>
        <ChartContainer config={investChartConfig} className="mt-4 h-[260px] w-full">
          <LineChart data={data.roiYoY} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
            <XAxis dataKey="month" tickLine={false} axisLine={false} />
            <YAxis tickLine={false} axisLine={false} width={36} unit="%" />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Legend />
            <Line
              type="monotone"
              dataKey="portfolio"
              stroke="var(--color-portfolio)"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="benchmark"
              stroke="var(--color-benchmark)"
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={false}
            />
          </LineChart>
        </ChartContainer>
      </div>

      <div className="panel p-6 lg:col-span-2">
        <h3 className="text-sm font-semibold">Tracked broker calls — returns</h3>
        <p className="text-xs text-muted-foreground">Individual call performance</p>
        <ChartContainer config={investChartConfig} className="mt-4 h-[240px] w-full">
          <BarChart
            data={data.brokerReturns}
            layout="vertical"
            margin={{ left: 8, right: 16, top: 8, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
            <XAxis type="number" unit="%" tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="broker" width={120} tickLine={false} axisLine={false} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="returnPct" radius={[0, 4, 4, 0]}>
              {data.brokerReturns.map((entry) => (
                <Cell key={entry.broker} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ChartContainer>
      </div>
    </div>
  );
}
