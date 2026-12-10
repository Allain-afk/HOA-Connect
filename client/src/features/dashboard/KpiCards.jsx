import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Skeleton } from "../../components/ui/States";
import { focusRing } from "../../components/ui/tokens";
import { cn } from "../../lib/utils";
import { formatPHP } from "../../lib/formatters";

export function KpiCards({ data, loading }) {
  const cards = [
    {
      label: "Total collected",
      value: formatPHP(data?.total_collected ?? 0),
      hint: "Open payments ledger",
      to: "/admin/payments",
      dot: "bg-primary-600",
    },
    {
      label: "Collection rate",
      value: `${data?.collection_rate ?? 0}%`,
      hint: "Share of invoices fully paid",
      to: "/admin/payments",
      dot: "bg-teal-600",
    },
    {
      label: "Overdue invoices",
      value: data?.overdue_count ?? 0,
      hint: "Resolve late accounts",
      to: "/admin/invoices?status=overdue",
      dot: "bg-red-600",
    },
    {
      label: "Pending invoices",
      value: data?.pending_count ?? 0,
      hint: "Review current billing",
      to: "/admin/invoices?status=pending",
      dot: "bg-amber-600",
    },
  ];

  return (
    // 1px gaps over a slate background draw the dividers between cells.
    <ul className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 min-[480px]:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <li key={card.label} className="min-w-0 bg-white">
          <Link
            to={card.to}
            className={cn("group block h-full px-4 py-4 transition-colors hover:bg-slate-50 sm:px-5", focusRing, "focus-visible:ring-inset focus-visible:ring-offset-0")}
          >
            <span className="flex items-center gap-2 text-[13px] font-medium text-slate-600">
              <span className={cn("h-2 w-2 rounded-full", card.dot)} aria-hidden="true" />
              {card.label}
            </span>
            {loading ? (
              <Skeleton className="mt-3 h-8 w-32" />
            ) : (
              <span className="mt-2 block break-words font-display text-2xl font-bold tracking-tight text-slate-900 lg:text-[26px]">
                {card.value}
              </span>
            )}
            <span className="mt-2 flex items-center gap-1 text-xs text-slate-500 group-hover:text-primary-700">
              {card.hint}
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
