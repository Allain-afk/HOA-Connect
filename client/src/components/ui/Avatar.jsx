import { cn } from "../../lib/utils";

export function Avatar({ name, className }) {
  return (
    <span
      aria-hidden="true"
      className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700", className)}
    >
      {name?.charAt(0).toUpperCase() ?? "?"}
    </span>
  );
}
