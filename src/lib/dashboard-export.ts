import {
  buildDashboardCsvRows,
  DASHBOARD_DATE_RANGE_LABELS,
  type DashboardDateRange,
} from "@/data/dashboard-analytics";
import { DASHBOARD_PORTFOLIO } from "@/data/dashboard-portfolio";

function escapeCsvCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export function downloadDashboardCsv(range: DashboardDateRange): void {
  const rows = buildDashboardCsvRows(range);
  const csv = rows.map((row) => row.map((cell) => escapeCsvCell(cell)).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `pivoton-dashboard-${range}-${new Date().toISOString().slice(0, 10)}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function downloadDashboardPdf(range: DashboardDateRange): void {
  const { protectionPercent, positions, brokerCalls } = DASHBOARD_PORTFOLIO;
  const rows = buildDashboardCsvRows(range);
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>Pivoton Dashboard Report</title>
<style>
body{font-family:system-ui,sans-serif;padding:32px;color:#0f172a}
h1{font-size:22px;margin:0 0 4px}
.meta{color:#64748b;font-size:12px;margin-bottom:24px}
section{margin-bottom:20px}
h2{font-size:14px;border-bottom:1px solid #e2e8f0;padding-bottom:6px}
table{width:100%;border-collapse:collapse;font-size:12px;margin-top:8px}
td,th{border:1px solid #e2e8f0;padding:6px 8px;text-align:left}
th{background:#f1f5f9}
</style></head><body>
<h1>Pivoton Analytics Report</h1>
<p class="meta">Range: ${DASHBOARD_DATE_RANGE_LABELS[range]} · Generated ${new Date().toLocaleString()}</p>
<section><h2>Protection</h2><p>${protectionPercent}% of portfolio covered</p></section>
<section><h2>Open positions</h2><table><tr><th>Name</th><th>Value</th><th>Change</th></tr>
${positions.map((p) => `<tr><td>${p.name}</td><td>${p.value}</td><td>${p.change}</td></tr>`).join("")}
</table></section>
<section><h2>Broker calls</h2><table><tr><th>Broker</th><th>Room</th><th>Result</th></tr>
${brokerCalls.map((c) => `<tr><td>${c.broker}</td><td>${c.room}</td><td>${c.result}</td></tr>`).join("")}
</table></section>
<section><h2>Data tables</h2><table>
${rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}
</table></section>
</body></html>`;

  const printWindow = window.open("", "_blank", "noopener,noreferrer,width=900,height=700");
  if (!printWindow) return;
  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
}
