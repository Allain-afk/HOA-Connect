import { PieChart } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardHeader } from "../../components/ui/Card";
import { EmptyState, ErrorState, Skeleton } from "../../components/ui/States";
import { focusRing } from "../../components/ui/tokens";
import { cn } from "../../lib/utils";

// Segment order keeps amber and red apart, which are hard to tell apart side by side.
const STATUSES = [
  { status: "paid", label: "Paid", color: "#0d9488" },
  { status: "pending", label: "Pending", color: "#d97706" },
  { status: "partial", label: "Partial", color: "#2563eb" },
  { status: "overdue", label: "Overdue", color: "#dc2626" },
  { status: "void", label: "Void", color: "#94a3b8" },
];

export function CollectionRateChart({ data, loading, error, onRetry }) {
  // get_dashboard_summary returns <status>_count fields.
  const rows = STATUSES.map((item) => ({ ...item, count: Number(data?.[`${item.status}_count`] ?? 0) }));
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  const share = (count) => `${Math.round((count / total) * 100)}%`;

  return (
    <Card className="flex h-full flex-col">
      <CardHeader title="Invoice status breakdown" description={total > 0 ? `${total} invoices` : "All invoices"} />
      {loading ? (
        <div className="space-y-3 p-5">
          <Skeleton className="h-3 w-full" />
          {STATUSES.map((item) => <Skeleton key={item.status} className="h-6 w-full" />)}
        </div>
      ) : error ? (
        <ErrorState title="Could not load invoice statuses" error={error} onRetry={onRetry} />
      ) : total === 0 ? (
        <EmptyState icon={PieChart} title="No invoices yet" description="Generate invoices to see their status here." />
      ) : (
        <div className="px-4 py-5 sm:px-5">
          <div className="flex h-3 gap-0.5 overflow-hidden rounded" aria-hidden="true">
            {rows.filter((row) => row.count > 0).map((row) => (
              <span key={row.status} title={`${row.label}: ${row.count}`} style={{ flexGrow: row.count, flexBasis: 0, minWidth: 3, background: row.color }} />
            ))}
          </div>
          <ul className="mt-4 divide-y divide-slate-100">
            {rows.map((row) => (
              <li key={row.status}>
                <Link
                  to={`/admin/invoices?status=${row.status}`}
                  className={cn("-mx-2 flex items-center gap-2.5 rounded-md px-2 py-2.5 text-sm hover:bg-slate-50", focusRing, "focus-visible:ring-offset-0")}
                >
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ background: row.color }} aria-hidden="true" />
                  <span className="flex-1 text-slate-700">{row.label}</span>
                  <span className="font-semibold tabular-nums text-slate-900">{row.count}</span>
                  <span className="w-10 text-right text-xs tabular-nums text-slate-500">{share(row.count)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
