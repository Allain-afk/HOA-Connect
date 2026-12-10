import { cn } from "../../lib/utils";

const TONES = {
  success: ["bg-teal-50 text-teal-800 ring-teal-600/25", "bg-teal-600"],
  warning: ["bg-amber-50 text-amber-800 ring-amber-600/25", "bg-amber-600"],
  danger: ["bg-red-50 text-red-700 ring-red-600/20", "bg-red-600"],
  info: ["bg-primary-50 text-primary-700 ring-primary-600/20", "bg-primary-600"],
  neutral: ["bg-slate-50 text-slate-700 ring-slate-500/20", "bg-slate-400"],
};

// Every status the admin pages display, so colour and wording stay consistent.
const STATUSES = {
  paid: ["success", "Paid"],
  pending: ["warning", "Pending"],
  partial: ["info", "Partial"],
  overdue: ["danger", "Overdue"],
  void: ["neutral", "Void"],
  active: ["success", "Active"],
  inactive: ["neutral", "Inactive"],
  open: ["warning", "Open"],
  in_progress: ["info", "In progress"],
  resolved: ["success", "Resolved"],
  cancelled: ["neutral", "Cancelled"],
  archived: ["neutral", "Archived"],
  valid: ["success", "Allowed"],
  expired: ["warning", "Expired"],
  revoked: ["danger", "Revoked"],
  exhausted: ["neutral", "Used up"],
};

export function Badge({ tone = "neutral", dot = false, className, children }) {
  const [style, dotStyle] = TONES[tone] ?? TONES.neutral;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        style,
        className
      )}
    >
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full", dotStyle)} aria-hidden="true" />}
      {children}
    </span>
  );
}

export function StatusBadge({ status, label, className }) {
  const [tone, fallback] = STATUSES[status] ?? ["neutral", status ?? "Unknown"];

  return (
    <Badge tone={tone} dot className={className}>
      {label ?? fallback}
    </Badge>
  );
}
