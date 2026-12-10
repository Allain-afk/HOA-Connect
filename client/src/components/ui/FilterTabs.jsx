import { cn } from "../../lib/utils";
import { focusRing } from "./tokens";

// Segmented filter with counts. Wraps onto a second line on narrow screens.
export function FilterTabs({ label, options, value, onChange, counts, touch = false }) {
  return (
    <div role="group" aria-label={label} className="max-w-full">
      <div className="inline-flex flex-wrap gap-0.5 rounded-lg border border-slate-200 bg-slate-100 p-0.5">
        {options.map((option) => {
          const active = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(option.value)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-[13px] font-medium transition-colors",
                touch && "h-11 px-4 text-sm",
                focusRing,
                "focus-visible:ring-inset focus-visible:ring-offset-0",
                active ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              )}
            >
              {option.label}
              {counts && <span className="tabular-nums text-slate-600">{counts[option.value] ?? 0}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
