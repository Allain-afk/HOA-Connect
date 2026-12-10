import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../../lib/utils";
import { Button } from "./Button";

export function Pagination({ page, pageSize, total, onPageChange, noun = "records", touch = false, className }) {
  if (total == null) return null;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const buttonSize = touch ? "h-11 px-4" : undefined;

  return (
    <nav aria-label={`${noun} pages`} className={cn("flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 sm:px-5", className)}>
      <p className="text-[13px] tabular-nums text-slate-600" aria-live="polite">
        {total === 0 ? `No ${noun}` : `Showing ${from}–${to} of ${total} ${noun}`}
      </p>
      {pages > 1 && (
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" className={buttonSize} disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Previous
          </Button>
          <span className="text-[13px] tabular-nums text-slate-600">
            {page} / {pages}
          </span>
          <Button variant="secondary" size="sm" className={buttonSize} disabled={page >= pages} onClick={() => onPageChange(page + 1)}>
            Next
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      )}
    </nav>
  );
}
