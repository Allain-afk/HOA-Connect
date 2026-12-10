import { Building2 } from "lucide-react";
import { cn } from "../../lib/utils";

export function Brand({ inverted = false, className }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600 shadow-sm ring-1 ring-inset ring-white/15">
        <Building2 className="h-4 w-4 text-white" aria-hidden />
      </span>
      <span
        className={cn(
          "whitespace-nowrap font-display text-[17px] font-bold tracking-tight",
          inverted ? "text-white" : "text-slate-900"
        )}
      >
        HOA-Connect
      </span>
    </span>
  );
}
