import { cn } from "../../lib/utils";
import { surface } from "./tokens";

export function Card({ className, ...props }) {
  return <section className={cn(surface, "min-w-0", className)} {...props} />;
}

export function CardHeader({ title, description, action, className }) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-5", className)}>
      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        {description && <p className="mt-0.5 text-[13px] text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}
