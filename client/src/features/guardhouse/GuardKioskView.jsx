import { useEffect, useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { GuardShell } from "../../components/layout/GuardShell";
import { Button } from "../../components/ui/Button";
import { Card, CardHeader } from "../../components/ui/Card";
import { ErrorState, ListSkeleton } from "../../components/ui/States";
import { useAuthStore } from "../../store/authStore";
import { GateQrPanel } from "./GateQrPanel";
import { LatestCheckIn } from "./LatestCheckIn";
import { LogDetailDialog } from "./LogDetailDialog";
import { LogRow } from "./LogRow";
import { ManualCheckInDialog } from "./ManualCheckInDialog";
import { useNow } from "./useNow";
import { useRecentVisitorLogs, useVisitorCounts, useVisitorLogsRealtime } from "./useVisitorLogs";
import { useWakeLock } from "./useWakeLock";

// The id of an entry that arrived while the screen was open, for a few seconds.
function useArrival(rows) {
  const newestId = rows ? (rows[0]?.id ?? null) : undefined; // undefined until loaded
  const [seen, setSeen] = useState(undefined);
  const [arrival, setArrival] = useState(null);

  // Adjusted during render so the highlight appears in the same paint as the row.
  if (newestId !== undefined && newestId !== seen) {
    setSeen(newestId);
    if (seen !== undefined && newestId) setArrival(rows[0]);
  }

  useEffect(() => {
    if (!arrival) return undefined;
    const timer = setTimeout(() => setArrival(null), 6000);
    return () => clearTimeout(timer);
  }, [arrival]);

  return arrival;
}

export default function GuardKioskView() {
  const profile = useAuthStore((state) => state.profile);
  const live = useVisitorLogsRealtime(profile?.hoa_id);
  useWakeLock();

  const now = useNow(30_000); // refreshes "2m ago" and rolls the totals at midnight
  const dayStart = useMemo(() => new Date(now.toDateString()), [now]);
  const recent = useRecentVisitorLogs(9);
  const counts = useVisitorCounts(dayStart);
  const arrival = useArrival(recent.data);
  const [selected, setSelected] = useState(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [latest, ...earlier] = recent.data ?? [];

  const totals = [
    ["Check-ins today", counts.data?.total, "text-slate-900"],
    ["Allowed", counts.data?.allowed, "text-teal-700"],
    ["Flagged", counts.data?.flagged, "text-red-700"],
  ];

  return (
    <GuardShell title="Gate" live={live}>
      <p className="sr-only" role="status" aria-live="assertive">
        {arrival &&
          `New check-in: ${arrival.visitor_name}, unit ${arrival.unit_number}, ${arrival.pass_status_at_entry === "valid" ? "pass valid" : "do not admit"}.`}
      </p>

      <dl className="mb-4 grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200">
        {totals.map(([label, value, color]) => (
          <div key={label} className="bg-white px-3 py-2.5 sm:px-5">
            <dt className="text-xs font-medium text-slate-600">{label}</dt>
            <dd className={`font-display text-2xl font-bold tabular-nums sm:text-3xl ${color}`}>{value ?? "—"}</dd>
          </div>
        ))}
      </dl>

      {/* Landscape tablets: code on the left, verdict and queue on the right. */}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,28rem)] lg:grid-rows-[auto_1fr]">
        <div className="min-w-0 lg:col-start-2 lg:row-start-1">
          {recent.error ? (
            <Card>
              <ErrorState title="Could not load check-ins" error={recent.error} onRetry={recent.refetch} />
            </Card>
          ) : recent.isLoading ? (
            <Card>
              <ListSkeleton rows={4} label="Loading check-ins" />
            </Card>
          ) : (
            <LatestCheckIn row={latest} isNew={!!arrival && arrival.id === latest?.id} onOpen={setSelected} />
          )}
        </div>

        <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <GateQrPanel onManualCheckIn={() => setManualOpen(true)} />
        </div>

        <Card className="overflow-hidden lg:col-start-2 lg:row-start-2">
          <CardHeader title="Earlier check-ins" />
          {earlier.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-600">No earlier entries.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {earlier.map((row) => (
                <LogRow key={row.id} row={row} onOpen={setSelected} showDate={new Date(row.entered_at) < dayStart} />
              ))}
            </ul>
          )}
          <div className="border-t border-slate-200 p-3">
            <Button variant="secondary" size="lg" block asChild>
              <Link to="/guardhouse/logs">
                Full visitor log
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </Card>
      </div>

      <LogDetailDialog row={selected} onClose={() => setSelected(null)} />
      <ManualCheckInDialog open={manualOpen} onClose={() => setManualOpen(false)} />
    </GuardShell>
  );
}
