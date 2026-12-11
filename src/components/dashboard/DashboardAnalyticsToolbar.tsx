import { ChevronDown, Download, FileSpreadsheet, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DASHBOARD_DATE_RANGE_LABELS,
  type DashboardDateRange,
} from "@/data/dashboard-analytics";
import { downloadDashboardCsv, downloadDashboardPdf } from "@/lib/dashboard-export";

interface DashboardAnalyticsToolbarProps {
  dateRange: DashboardDateRange;
  onDateRangeChange: (range: DashboardDateRange) => void;
}

export function DashboardAnalyticsToolbar({
  dateRange,
  onDateRangeChange,
}: DashboardAnalyticsToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Select value={dateRange} onValueChange={(value) => onDateRangeChange(value as DashboardDateRange)}>
        <SelectTrigger className="h-9 w-[180px] border-slate-700 bg-[#0f172a] text-sm">
          <SelectValue placeholder="Date range" />
        </SelectTrigger>
        <SelectContent>
          {(Object.keys(DASHBOARD_DATE_RANGE_LABELS) as DashboardDateRange[]).map((key) => (
            <SelectItem key={key} value={key}>
              {DASHBOARD_DATE_RANGE_LABELS[key]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" size="sm" className="gap-1.5">
            <Download className="h-3.5 w-3.5" />
            Export report
            <ChevronDown className="h-3.5 w-3.5 opacity-70" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem
            onClick={() => {
              downloadDashboardPdf(dateRange);
              toast.success("PDF report opened — use Print to save");
            }}
          >
            <FileText className="mr-2 h-4 w-4" />
            Export PDF
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              downloadDashboardCsv(dateRange);
              toast.success("CSV downloaded");
            }}
          >
            <FileSpreadsheet className="mr-2 h-4 w-4" />
            Export CSV / Excel
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
