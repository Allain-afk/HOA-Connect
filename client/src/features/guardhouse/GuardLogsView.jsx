import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, AlertTriangle, Clock, ShieldCheck, Loader2 } from "lucide-react";
import { GuardShell } from "../../components/layout/GuardShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/Table";
import { supabase } from "../../lib/supabase";
import { queryClient } from "../../lib/queryClient";
import { useAuthStore } from "../../store/authStore";
import { useVisitorLogs } from "./useVisitorLogs";

const PURPOSE_LABEL = {
  delivery: "Delivery",
  meeting:  "Meeting",
  guest:    "Guest",
  service:  "Service",
  other:    "Other",
};

function formatTime(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function formatDate(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
}

function StatusPill({ status }) {
  const map = {
    valid:     { label: "Allowed", variant: "default" },
    expired:   { label: "Expired", variant: "secondary" },
    revoked:   { label: "Revoked", variant: "destructive" },
    exhausted: { label: "Used up", variant: "outline" },
  };
  const meta = map[status] ?? map.valid;
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

function useGuardRealtime(hoaId) {
  useEffect(() => {
    if (!hoaId) return undefined;
    const channel = supabase
      .channel(`guard-logs-${hoaId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "visitor_logs", filter: `hoa_id=eq.${hoaId}` },
        () => queryClient.invalidateQueries({ queryKey: ["visitor-logs"] })
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [hoaId]);
}

export default function GuardLogsView() {
  const { profile } = useAuthStore();
  useGuardRealtime(profile?.hoa_id);
  const { data: logs = [], isLoading } = useVisitorLogs({ limit: 200 });
  const [filter, setFilter] = useState("");

  // Highlight newly-arrived rows briefly.
  const seenRef = useRef(null);
  const [flashId, setFlashId] = useState(null);
  useEffect(() => {
    if (!logs.length) return;
    if (seenRef.current === null) {
      seenRef.current = new Set(logs.map((row) => row.id));
      return;
    }
    const newest = logs[0];
    if (!seenRef.current.has(newest.id)) {
      seenRef.current.add(newest.id);
      const flashTimer = window.setTimeout(() => setFlashId(newest.id), 0);
      const clearTimer = window.setTimeout(() => setFlashId(null), 2500);
      return () => {
        window.clearTimeout(flashTimer);
        window.clearTimeout(clearTimer);
      };
    }
  }, [logs]);

  const filtered = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    if (!needle) return logs;
    return logs.filter((row) =>
      [row.visitor_name, row.unit_number, row.vehicle_plate, row.phone]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(needle))
    );
  }, [logs, filter]);

  const todayCount = useMemo(
    () => logs.filter((row) => new Date(row.entered_at).toDateString() === new Date().toDateString()).length,
    [logs]
  );

  return (
    <GuardShell
      title="Visitor Logs"
      subtitle="Live audit feed · read-only"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <StatCard label="Entries today" value={todayCount} icon={Clock} accent="bg-blue-50 text-blue-700 border-blue-100" />
          <StatCard label="Total recorded" value={logs.length} icon={ShieldCheck} accent="bg-emerald-50 text-emerald-700 border-emerald-100" />
          <StatCard
            label="Denied / invalid"
            value={logs.filter((row) => row.pass_status_at_entry !== "valid").length}
            icon={AlertTriangle}
            accent="bg-rose-50 text-rose-700 border-rose-100"
          />
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
              <div>
                <CardTitle>Live entries</CardTitle>
                <CardDescription>Newest first · pushes in real time. Logs cannot be edited or deleted.</CardDescription>
              </div>
              <div className="w-full sm:w-72">
                <input
                  type="text"
                  placeholder="Search name, unit, plate, phone…"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {isLoading ? (
              <div className="px-5 py-6 text-sm text-muted-foreground flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading log…
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={ShieldCheck}
                title={logs.length === 0 ? "No entries yet" : "No matches"}
                description={
                  logs.length === 0
                    ? "When a visitor scans the gate QR, their entry will appear here instantly."
                    : "Try a different search term or clear the filter."
                }
              />
            ) : (
              <ul className="divide-y divide-border">
                {filtered.map((row) => {
                  const isNew = row.id === flashId;
                  const denied = row.pass_status_at_entry !== "valid";
                  return (
                    <li
                      key={row.id}
                      className={
                        "flex items-start gap-3 px-4 py-3 transition-colors duration-700 sm:gap-4 sm:px-5 sm:py-4 " +
                        (isNew ? "bg-emerald-50 ring-1 ring-emerald-200" : "hover:bg-slate-50/50")
                      }
                    >
                      <div
                        className={
                          "shrink-0 mt-0.5 h-9 w-9 rounded-full flex items-center justify-center border " +
                          (denied
                            ? "bg-rose-50 border-rose-200 text-rose-600"
                            : "bg-emerald-50 border-emerald-200 text-emerald-600")
                        }
                      >
                        {denied ? <AlertTriangle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <p className="min-w-0 max-w-full truncate font-semibold text-slate-900">{row.visitor_name}</p>
                          <Badge variant="outline" className="text-[10px]">
                            {PURPOSE_LABEL[row.purpose] ?? row.purpose}
                          </Badge>
                          <StatusPill status={row.pass_status_at_entry} />
                        </div>
                        <p className="mt-1 break-words text-xs text-muted-foreground">
                          Unit <span className="font-mono font-medium text-slate-700">{row.unit_number}</span>
                          {row.vehicle_plate && (
                            <> · Plate <span className="font-mono text-slate-700">{row.vehicle_plate}</span></>
                          )}
                          {row.phone && <> · {row.phone}</>}
                        </p>
                        {/* Mobile-only timestamp inline (the right column is hidden on phones) */}
                        <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500 sm:hidden">
                          {formatTime(row.entered_at)} · {formatDate(row.entered_at)}
                        </p>
                      </div>
                      <div className="hidden shrink-0 text-right sm:block">
                        <p className="font-mono text-sm font-medium text-slate-700 tabular-nums">
                          {formatTime(row.entered_at)}
                        </p>
                        <p className="mt-0.5 text-[10px] text-muted-foreground">{formatDate(row.entered_at)}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </GuardShell>
  );
}

function StatCard({ label, value, icon, accent }) {
  const Icon = icon;

  return (
    <Card>
      <CardContent className="p-4 flex items-center gap-3">
        <div className={`h-10 w-10 rounded-lg flex items-center justify-center border ${accent}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{value}</p>
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}
