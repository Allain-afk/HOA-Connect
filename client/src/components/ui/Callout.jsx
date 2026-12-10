import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { cn } from "../../lib/utils";

const TONES = {
  info: [Info, "border-primary-200 bg-primary-50 text-primary-800"],
  success: [CheckCircle2, "border-teal-200 bg-teal-50 text-teal-800"],
  warning: [AlertTriangle, "border-amber-200 bg-amber-50 text-amber-800"],
  danger: [XCircle, "border-red-200 bg-red-50 text-red-800"],
};

export function Callout({ tone = "info", className, children }) {
  const [Icon, style] = TONES[tone];

  return (
    <div role={tone === "danger" ? "alert" : undefined} className={cn("flex gap-2.5 rounded-md border px-3 py-2.5 text-[13px]", style, className)}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
