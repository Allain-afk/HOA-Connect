import { useCallback, useDeferredValue, useState } from "react";
import { PenLine, Search, ShieldCheck, X } from "lucide-react";
import { GuardShell } from "../../components/layout/GuardShell";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { FilterTabs } from "../../components/ui/FilterTabs";
import { Pagination } from "../../components/ui/Pagination";
import { EmptyState, ErrorState, ListSkeleton } from "../../components/ui/States";
import { control, focusRing } from "../../components/ui/tokens";
import { usePageClamp } from "../../components/ui/usePageClamp";
import { cn } from "../../lib/utils";
import { useAuthStore } from "../../store/authStore";
import { LogDetailDialog } from "./LogDetailDialog";
import { LogRow } from "./LogRow";
import { ManualCheckInDialog } from "./ManualCheckInDialog";
import { useNow } from "./useNow";
import { useVisitorLogPage, useVisitorLogsRealtime } from "./useVisitorLogs";

const PAGE_SIZE = 25;
const RANGES = [
  { value: "today", label: "Today", days: 0 },
  { value: "week", label: "7 days", days: 6 },
  { value: "all", label: "All time" },
];
const STATUSES = [
  { value: "", label: "All" },
  { value: "valid", label: "Allowed" },
  { value: "flagged", label: "Flagged" },
];

function rangeStart(range, now) {
  const { days } = RANGES.find((item) => item.value === range);
  if (days === undefined) return null;
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - days);
}

export default function GuardLogsView() {
  const profile = useAuthStore((state) => state.profile);
  const live = useVisitorLogsRealtime(profile?.hoa_id);
  const now = useNow(60_000);

  const [text, setText] = useState("");
  const [range, setRange] = useState("today");
  const [status, setStatus] = useState("");
  const [page, setPageState] = useState(1);
  const [selected, setSelected] = useState(null);
  const [manualOpen, setManualOpen] = useState(false);
  const search = useDeferredValue(text.trim());
  const setPage = useCallback((next) => setPageState(next), []);

  const logs = useVisitorLogPage({ search, status, from: rangeStart(range, now), page, pageSize: PAGE_SIZE });
  usePageClamp(logs.error, page, setPage);
  const rows = logs.data?.rows ?? [];

  const change = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  return (
    <GuardShell title="Visitor log" live={live}>
      <div className="mb-3 flex flex-col gap-3 xl:flex-row xl:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" aria-hidden="true" />
          <input
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            aria-label="Search visitors"
            placeholder="Name, unit, plate or phone"
            value={text}
            onChange={(event) => change(setText)(event.target.value)}
            className={cn(control, "h-14 pl-12 pr-14 sm:text-base [&::-webkit-search-cancel-button]:hidden")}
          />
          {text && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => change(setText)("")}
              className={cn("absolute right-1.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100", focusRing)}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FilterTabs touch label="Date range" options={RANGES} value={range} onChange={change(setRange)} />
          <FilterTabs touch label="Pass status" options={STATUSES} value={status} onChange={change(setStatus)} />
          <Button variant="secondary" size="sm" onClick={() => setManualOpen(true)}>
            <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
            Manual entry
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        {logs.error ? (
          <ErrorState title="Could not load the visitor log" error={logs.error} onRetry={logs.refetch} />
        ) : logs.isLoading ? (
          <ListSkeleton rows={6} label="Loading visitor log" />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title={search || status ? "No matching entries" : "No entries in this period"}
            description={range === "all" ? undefined : "Choose All time to look further back."}
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {rows.map((row) => (
              <LogRow key={row.id} row={row} onOpen={setSelected} showDate={range !== "today"} />
            ))}
          </ul>
        )}
        {logs.data && <Pagination touch page={page} pageSize={PAGE_SIZE} total={logs.data.count} onPageChange={setPage} noun="entries" />}
      </Card>
      <p className="mt-3 text-xs text-slate-500">Entries are written by the server and cannot be edited or deleted.</p>

      <LogDetailDialog row={selected} onClose={() => setSelected(null)} />
      <ManualCheckInDialog open={manualOpen} onClose={() => setManualOpen(false)} />
    </GuardShell>
  );
}
