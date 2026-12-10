import { Check, ChevronRight, TriangleAlert } from "lucide-react";
import { StatusBadge } from "../../components/ui/Badge";
import { focusRing } from "../../components/ui/tokens";
import { cn } from "../../lib/utils";
import { formatLogDate, formatLogTime, purposeLabel } from "./visitorLog";

export function StatusIcon({ allowed, className }) {
  return (
    <span
      aria-hidden="true"
      className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-md", allowed ? "bg-teal-50 text-teal-700" : "bg-red-50 text-red-700", className)}
    >
      {allowed ? <Check className="h-5 w-5" /> : <TriangleAlert className="h-5 w-5" />}
    </span>
  );
}

// A whole-row touch target that opens the entry's details.
export function LogRow({ row, onOpen, isNew = false, showDate = false }) {
  const allowed = row.pass_status_at_entry === "valid";

  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(row)}
        className={cn(
          "flex min-h-[4.75rem] w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 active:bg-slate-100 sm:px-5",
          focusRing,
          "focus-visible:ring-inset focus-visible:ring-offset-0",
          isNew && "bg-primary-50"
        )}
      >
        <StatusIcon allowed={allowed} />
        <span className="min-w-0 flex-1">
          <span className="block break-words text-base font-semibold text-slate-900">{row.visitor_name}</span>
          <span className="block break-words text-sm text-slate-600">
            Unit {row.unit_number} · {purposeLabel(row.purpose)}
            {row.vehicle_plate && ` · ${row.vehicle_plate}`}
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1">
          <StatusBadge status={row.pass_status_at_entry} />
          <span className="text-xs tabular-nums text-slate-500">
            {showDate && `${formatLogDate(row.entered_at)} · `}
            {formatLogTime(row.entered_at)}
          </span>
        </span>
        <ChevronRight className="hidden h-5 w-5 shrink-0 text-slate-400 sm:block" aria-hidden="true" />
      </button>
    </li>
  );
}
