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
import { getSpendingAnalytics, type DashboardDateRange } from "@/data/dashboard-analytics";

const spendChartConfig = {
  currentYear: { label: "Current year", color: "#10b981" },
  previousYear: { label: "Previous year", color: "#64748b" },
  inflow: { label: "Inflow", color: "#06b6d4" },
  outflow: { label: "Outflow", color: "#f59e0b" },
};

interface DashboardSpendingAnalyticsProps {
  dateRange: DashboardDateRange;
}

export function DashboardSpendingAnalytics({ dateRange }: DashboardSpendingAnalyticsProps) {
  const data = getSpendingAnalytics(dateRange);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="panel p-6 lg:col-span-2 lg:grid lg:grid-cols-2 lg:gap-6">
        <div>
          <h3 className="text-sm font-semibold">Expense breakdown by category</h3>
          <p className="text-xs text-muted-foreground">Subscriptions, fees, operations, personal</p>
          <ChartContainer config={{}} className="mx-auto mt-4 h-[260px] max-w-sm">
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent nameKey="category" />} />
              <Pie
                data={data.categories}
                dataKey="amount"
                nameKey="category"
                innerRadius={56}
                outerRadius={88}
                paddingAngle={2}
              >
                {data.categories.map((entry) => (
                  <Cell key={entry.category} fill={entry.fill} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
        </div>
        <ul className="space-y-2 self-center text-sm">
          {data.categories.map((row) => (
            <li key={row.category} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: row.fill }} />
                {row.category}
              </span>
              <span className="font-medium">${row.amount.toLocaleString()}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="panel p-6">
        <h3 className="text-sm font-semibold">Monthly spending — YoY</h3>
        <p className="text-xs text-muted-foreground">Current vs previous year</p>
        <ChartContainer config={spendChartConfig} className="mt-4 h-[280px] w-full">
          <LineChart data={data.spendYoY} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
            <XAxis dataKey="month" tickLine={false} axisLine={false} />
            <YAxis tickLine={false} axisLine={false} width={40} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Legend />
            <Line
              type="monotone"
              dataKey="currentYear"
              stroke="var(--color-currentYear)"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="previousYear"
              stroke="var(--color-previousYear)"
              strokeWidth={2}
              strokeDasharray="4 4"
              dot={false}
            />
          </LineChart>
        </ChartContainer>
      </div>

      <div className="panel p-6">
        <h3 className="text-sm font-semibold">Cash inflow vs outflow</h3>
        <p className="text-xs text-muted-foreground">Stacked monthly cash movement</p>
        <ChartContainer config={spendChartConfig} className="mt-4 h-[280px] w-full">
          <BarChart data={data.cashFlow} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
            <XAxis dataKey="month" tickLine={false} axisLine={false} />
            <YAxis tickLine={false} axisLine={false} width={48} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Legend />
            <Bar dataKey="inflow" stackId="cash" fill="var(--color-inflow)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="outflow" stackId="cash" fill="var(--color-outflow)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartContainer>
      </div>
    </div>
  );
}
