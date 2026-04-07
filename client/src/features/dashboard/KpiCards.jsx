import { TrendingUp, AlertCircle, FileText, CheckCircle2 } from "lucide-react";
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
    format: (v) => formatPHP(v ?? 0),
  },
  {
    key: "collection_rate",
    label: "Collection Rate",
    icon: CheckCircle2,
    accent: "bg-emerald-600/5",
    iconWrapper: "bg-emerald-50 text-emerald-600",
    valueClass: "text-slate-900",
    format: (v) => `${v ?? 0}%`,
  },
  {
    key: "overdue_count",
    label: "Overdue Invoices",
    icon: AlertCircle,
    accent: "bg-red-600/5",
    iconWrapper: "bg-red-50 text-red-600",
    valueClass: "text-red-500",
    format: (v) => v ?? 0,
  },
  {
    key: "pending_count",
    label: "Pending Invoices",
    icon: FileText,
    accent: "bg-amber-600/5",
    iconWrapper: "bg-amber-50 text-amber-600",
    valueClass: "text-amber-600",
    format: (v) => v ?? 0,
  },
];

export function KpiCards({ data, loading }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {KPI_CONFIG.map(({ key, label, icon: Icon, accent, iconWrapper, valueClass, format }) => (
        <div key={key}
          className="bg-white p-8 rounded-[32px] shadow-[0_12px_40px_rgba(37,99,235,0.04)] border border-slate-50 relative overflow-hidden group hover:-translate-y-1 transition-transform duration-300">
          <div className={`absolute top-0 right-0 w-32 h-32 ${accent} rounded-full -mr-16 -mt-16 transition-transform duration-500 group-hover:scale-125`}></div>
          <div className="relative z-10">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-6 shadow-sm ${iconWrapper}`}>
              <Icon className="h-5 w-5" />
            </div>
            <p className="text-slate-500 text-sm font-medium mb-1 font-sans">{label}</p>
            {loading ? (
              <Skeleton className="h-10 w-24 mt-2" />
            ) : (
              <h4 className={`text-4xl font-extrabold tracking-tighter ${valueClass}`}>{format(data?.[key])}</h4>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
