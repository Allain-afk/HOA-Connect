import { cn } from "../../../lib/utils";

const MONTHS = [
  { month: "Jul", collected: 64 },
  { month: "Aug", collected: 72 },
  { month: "Sep", collected: 68 },
  { month: "Oct", collected: 81 },
  { month: "Nov", collected: 74 },
  { month: "Dec", collected: 78 },
];

export function CollectionBars({ className }) {
  return (
    <div className={cn("flex items-end gap-2 sm:gap-3", className)}>
      {MONTHS.map(({ month, collected }) => (
        <div key={month} className="flex h-full flex-1 flex-col items-center gap-1.5">
          <div className="relative w-full max-w-8 flex-1 rounded-t-md bg-primary-100">
            <div className="absolute inset-x-0 bottom-0 rounded-t-md bg-primary-600" style={{ height: `${collected}%` }} />
          </div>
          <span className="text-[10px] font-medium text-slate-500">{month}</span>
        </div>
      ))}
    </div>
  );
}
