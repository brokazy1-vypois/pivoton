import { FileSpreadsheet, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  buildDashboardCsvRows,
  DASHBOARD_DATE_RANGE_LABELS,
  type DashboardDateRange,
} from "@/data/dashboard-analytics";
import { downloadDashboardCsv, downloadDashboardPdf } from "@/lib/dashboard-export";

interface DashboardExportCenterProps {
  dateRange: DashboardDateRange;
}

export function DashboardExportCenter({ dateRange }: DashboardExportCenterProps) {
  const previewRows = buildDashboardCsvRows(dateRange).slice(0, 14);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <div className="panel space-y-4 p-7">
        <h2 className="text-sm font-semibold">Export center</h2>
        <p className="text-sm text-muted-foreground">
          Download a visual PDF summary or raw CSV for spending, cash flow, allocation, and broker
          performance for{" "}
          <span className="text-foreground">{DASHBOARD_DATE_RANGE_LABELS[dateRange]}</span>.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            className="gap-2 bg-emerald-600 hover:bg-emerald-500"
            onClick={() => {
              downloadDashboardPdf(dateRange);
              toast.success("PDF report ready to print / save");
            }}
          >
            <FileText className="h-4 w-4" />
            Export PDF
          </Button>
          <Button
            variant="secondary"
            className="gap-2"
            onClick={() => {
              downloadDashboardCsv(dateRange);
              toast.success("CSV downloaded");
            }}
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="panel overflow-hidden p-0">
        <div className="border-b border-border px-4 py-3 text-xs font-medium text-muted-foreground">
          Data preview
        </div>
        <div className="custom-scrollbar max-h-[420px] overflow-auto p-4">
          <table className="w-full text-left text-xs">
            <tbody>
              {previewRows.map((row, index) => (
                <tr key={`${index}-${row.join("-")}`} className="border-b border-border/60">
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex} className="py-2 pr-4 text-muted-foreground">
                      {cell || "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
