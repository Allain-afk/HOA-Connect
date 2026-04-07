import { cn } from "../../lib/utils";

const STATUS_STYLES = {
  pending:  "badge-pending",
  paid:     "badge-paid",
  overdue:  "badge-overdue",
  partial:  "badge-partial",
  void:     "badge-void",
  active:   "bg-emerald-100 text-emerald-800 border border-emerald-200",
  inactive: "bg-slate-100 text-slate-600 border border-slate-200",
  admin:    "bg-blue-100 text-blue-800 border border-blue-200",
  resident: "bg-purple-100 text-purple-800 border border-purple-200",
};

const STATUS_LABELS = {
  pending:  "Pending",
  paid:     "Paid",
  overdue:  "Overdue",
  partial:  "Partial",
  void:     "Void",
  active:   "Active",
  inactive: "Inactive",
  admin:    "Admin",
  resident: "Resident",
};

export function Badge({ status, label, className }) {
  const style = STATUS_STYLES[status] ?? "bg-gray-100 text-gray-700 border border-gray-200";
  const displayLabel = label ?? STATUS_LABELS[status] ?? status;
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", style, className)}>
      {displayLabel}
    </span>
  );
}
