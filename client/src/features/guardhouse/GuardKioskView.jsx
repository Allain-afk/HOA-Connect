import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  Loader2,
  ArrowRight,
} from "lucide-react";
import { GuardShell } from "../../components/layout/GuardShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { supabase } from "../../lib/supabase";
import { queryClient } from "../../lib/queryClient";
import { useAuthStore } from "../../store/authStore";
import { useVisitorLogs } from "./useVisitorLogs";
import { GateQrCard } from "./GateQrCard";

const PURPOSE_LABEL = {
  delivery: "Delivery",
  meeting:  "Meeting",
  guest:    "Guest",
  service:  "Service",
  other:    "Other",
};

function formatTime(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit" });
}

function useGuardRealtime(hoaId) {
  useEffect(() => {
    if (!hoaId) return undefined;
    const channel = supabase
      .channel(`guard-kiosk-${hoaId}`)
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

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export default function GuardKioskView() {
  const { profile } = useAuthStore();
  useGuardRealtime(profile?.hoa_id);
  const { data: logs = [], isLoading: logsLoading } = useVisitorLogs({ limit: 30 });
  const now = useClock();

  // Highlight newly-arrived logs for ~2.5s.
  const seenIdsRef = useRef(null);
  const [flashId, setFlashId] = useState(null);
  useEffect(() => {
    if (!logs.length) return;
    if (seenIdsRef.current === null) {
      seenIdsRef.current = new Set(logs.map((row) => row.id));
      return;
    }
    const newest = logs[0];
    if (!seenIdsRef.current.has(newest.id)) {
      seenIdsRef.current.add(newest.id);
      const flashTimer = window.setTimeout(() => setFlashId(newest.id), 0);
      const clearTimer = window.setTimeout(() => setFlashId(null), 2500);
      return () => {
        window.clearTimeout(flashTimer);
        window.clearTimeout(clearTimer);
      };
    }
  }, [logs]);

  const todayCount = useMemo(
    () => logs.filter((row) => new Date(row.entered_at).toDateString() === now.toDateString()).length,
    [logs, now]
  );
  const deniedCount = useMemo(
    () => logs.filter((row) => row.pass_status_at_entry !== "valid").length,
    [logs]
  );

  return (
    <GuardShell
      title="Visitor Monitor"
      subtitle="Live entries from the front gate"
      actions={
        <div className="text-right">
          <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {now.toLocaleTimeString("en-PH", { hour12: false })}
          </p>
          <p className="text-[11px] uppercase tracking-[0.18em] text-slate-400">
            {now.toLocaleDateString("en-PH", { weekday: "long", month: "short", day: "numeric" })}
          </p>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <StatCard label="Entries today" value={todayCount} icon={Clock} accent="bg-blue-50 text-blue-700 border-blue-100" />
          <StatCard label="Total recorded" value={logs.length} icon={ShieldCheck} accent="bg-emerald-50 text-emerald-700 border-emerald-100" />
          <StatCard label="Denied / invalid" value={deniedCount} icon={AlertTriangle} accent="bg-rose-50 text-rose-700 border-rose-100" />
        </div>

        {/* QR-first layout: huge gate QR takes the main column, recent entries
            live as a narrow side rail. Full history lives at /guardhouse/logs. */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4">
          <div className="flex justify-center">
            <div className="w-full max-w-2xl">
              <GateQrCard size="xl" />
            </div>
          </div>

          <Card className="lg:max-h-[calc(100vh-16rem)] flex flex-col">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle>Recent entries</CardTitle>
                  <CardDescription>Last {Math.min(logs.length, 6)} · pushes live</CardDescription>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                  </span>
                  Live
                </span>
              </div>
            </CardHeader>
            <CardContent className="px-0 pb-0 flex-1 overflow-y-auto">
              {logsLoading ? (
                <div className="px-5 py-6 text-sm text-muted-foreground flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading log…
                </div>
              ) : logs.length === 0 ? (
                <div className="px-5 py-8 text-center">
                  <ShieldCheck className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                  <p className="text-sm font-medium text-slate-700">No entries yet</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Visitor entries will appear here instantly.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {logs.slice(0, 6).map((row) => {
                    const isNew = row.id === flashId;
                    const denied = row.pass_status_at_entry !== "valid";
                    return (
                      <li
                        key={row.id}
                        className={
                          "px-4 py-3 transition-colors duration-700 " +
                          (isNew ? "bg-emerald-50 ring-1 ring-emerald-200" : "hover:bg-slate-50/50")
                        }
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={
                              "shrink-0 mt-0.5 h-7 w-7 rounded-full flex items-center justify-center border " +
                              (denied
                                ? "bg-rose-50 border-rose-200 text-rose-600"
                                : "bg-emerald-50 border-emerald-200 text-emerald-600")
                            }
                          >
                            {denied ? <AlertTriangle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="min-w-0 truncate text-sm font-semibold text-slate-900">
                                {row.visitor_name}
                              </p>
                              <span className="shrink-0 whitespace-nowrap font-mono text-[10px] text-muted-foreground tabular-nums">
                                {formatTime(row.entered_at)}
                              </span>
                            </div>
                            <p className="mt-0.5 break-words text-[11px] text-muted-foreground">
                              <Badge variant="outline" className="text-[9px] mr-1 align-middle">
                                {PURPOSE_LABEL[row.purpose] ?? row.purpose}
                              </Badge>
                              Unit <span className="font-mono text-slate-700">{row.unit_number}</span>
                            </p>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
            <div className="border-t border-border px-4 py-3 bg-slate-50/40">
              <Link
                to="/guardhouse/logs"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800"
              >
                View full visitor log
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Card>
        </div>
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
