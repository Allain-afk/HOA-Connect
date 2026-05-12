import { createElement } from "react";
import { ArrowRight, AlertCircle, FileText, CheckCircle2, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { formatPHP } from "../../lib/formatters";
import { Skeleton } from "../../components/ui/Table";

const KPI_CONFIG = [
  {
    key: "total_collected",
    label: "Total Collected",
    icon: TrendingUp,
    accent: "bg-blue-600/5",
    iconWrapper: "bg-blue-50 text-blue-600",
    valueClass: "text-slate-900",
    format: (value) => formatPHP(value ?? 0),
    to: "/admin/payments",
    cta: "Open payments ledger",
  },
  {
    key: "collection_rate",
    label: "Collection Rate",
    icon: CheckCircle2,
    accent: "bg-emerald-600/5",
    iconWrapper: "bg-emerald-50 text-emerald-600",
    valueClass: "text-slate-900",
    format: (value) => `${value ?? 0}%`,
    to: "/admin/payments",
    cta: "Review posted collections",
  },
  {
    key: "overdue_count",
    label: "Overdue Invoices",
    icon: AlertCircle,
    accent: "bg-red-600/5",
    iconWrapper: "bg-red-50 text-red-600",
    valueClass: "text-red-500",
    format: (value) => value ?? 0,
    to: "/admin/invoices?status=overdue",
    cta: "Resolve late accounts",
  },
  {
    key: "pending_count",
    label: "Pending Invoices",
    icon: FileText,
    accent: "bg-amber-600/5",
    iconWrapper: "bg-amber-50 text-amber-600",
    valueClass: "text-amber-600",
    format: (value) => value ?? 0,
    to: "/admin/invoices?status=pending",
    cta: "Review current billing",
  },
];

export function KpiCards({ data, loading }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
      {KPI_CONFIG.map(({ key, label, icon, accent, iconWrapper, valueClass, format, to, cta }) => (
        <Link
          key={key}
          to={to}
          className="group relative overflow-hidden rounded-2xl border border-slate-50 bg-white p-4 shadow-[0_12px_40px_rgba(37,99,235,0.04)] transition-transform duration-300 hover:-translate-y-1 sm:rounded-3xl sm:p-6 lg:rounded-[32px] lg:p-8"
        >
          <div className={`absolute right-0 top-0 h-32 w-32 rounded-full ${accent} -mr-16 -mt-16 transition-transform duration-500 group-hover:scale-125`} />

          <div className="relative z-10">
            <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-xl shadow-sm sm:mb-5 sm:h-11 sm:w-11 sm:rounded-2xl lg:mb-6 lg:h-12 lg:w-12 ${iconWrapper}`}>
              {createElement(icon, { className: "h-4 w-4 sm:h-5 sm:w-5" })}
            </div>
            <p className="mb-1 text-[11px] font-medium leading-tight text-slate-500 sm:text-sm">{label}</p>
            {loading ? (
              <Skeleton className="mt-2 h-7 w-20 sm:h-9 sm:w-24 lg:h-10" />
            ) : (
              <h4 className={`text-xl font-extrabold tracking-tight sm:text-3xl lg:text-4xl lg:tracking-tighter ${valueClass}`}>
                {format(data?.[key])}
              </h4>
            )}
            <div className="mt-3 hidden items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400 transition-colors group-hover:text-blue-600 sm:flex sm:mt-4 lg:mt-5 sm:text-xs">
              <span className="truncate">{cta}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
