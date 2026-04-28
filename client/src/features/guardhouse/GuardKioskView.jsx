import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ShieldCheck,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  Clock,
  TicketCheck,
  Loader2,
} from "lucide-react";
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
  return new Date(iso).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });
}

function StatusPill({ status }) {
  const map = {
    valid:     { label: "ALLOWED",  classes: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40" },
    expired:   { label: "EXPIRED",  classes: "bg-rose-500/15 text-rose-300 border-rose-500/40" },
    revoked:   { label: "REVOKED",  classes: "bg-rose-500/15 text-rose-300 border-rose-500/40" },
    exhausted: { label: "USED UP",  classes: "bg-amber-500/15 text-amber-300 border-amber-500/40" },
  };
  const meta = map[status] ?? map.valid;
  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${meta.classes}`}>
      {status === "valid" ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
      {meta.label}
    </span>
  );
}

function useActivePasses(hoaId) {
  return useQuery({
    queryKey: ["guard-active-passes", hoaId],
    queryFn: async () => {
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from("visitor_passes")
        .select("id, label, unit_number, valid_from, valid_until")
        .lte("valid_from", nowIso)
        .gte("valid_until", nowIso)
        .order("valid_until", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!hoaId,
    refetchInterval: 30_000,   // catch passes that expire passively
  });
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
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "visitor_passes", filter: `hoa_id=eq.${hoaId}` },
        () => queryClient.invalidateQueries({ queryKey: ["guard-active-passes"] })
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
  const { profile, logout } = useAuthStore();
  useGuardRealtime(profile?.hoa_id);
  const { data: logs = [], isLoading: logsLoading } = useVisitorLogs({ limit: 30 });
  const { data: activePasses = [], isLoading: passesLoading } = useActivePasses(profile?.hoa_id);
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
      setFlashId(newest.id);
      const t = setTimeout(() => setFlashId(null), 2500);
      return () => clearTimeout(t);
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
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header */}
      <header className="px-6 py-4 border-b border-white/10 bg-slate-900/80 backdrop-blur flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center">
            <ShieldCheck className="h-5 w-5 text-emerald-300" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-emerald-300/80">Guardhouse · Live</p>
            <h1 className="text-lg font-semibold">Visitor Monitor</h1>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-right">
            <p className="font-mono text-2xl tabular-nums">{now.toLocaleTimeString("en-PH", { hour12: false })}</p>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">
              {now.toLocaleDateString("en-PH", { weekday: "long", month: "short", day: "numeric" })}
            </p>
          </div>
          <div className="text-right hidden sm:block">
            <p className="text-sm font-medium">{profile?.full_name ?? "Guard"}</p>
            <button
              onClick={logout}
              className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200 transition"
            >
              <LogOut className="h-3 w-3" /> Sign out
            </button>
          </div>
        </div>
      </header>

      {/* Stats */}
      <div className="px-6 py-4 grid grid-cols-3 gap-3 border-b border-white/5">
        <Stat icon={Clock}         label="Entries today"     value={todayCount}            tone="indigo" />
        <Stat icon={TicketCheck}   label="Active passes now" value={activePasses.length}   tone="emerald" />
        <Stat icon={AlertTriangle} label="Denied / invalid"  value={deniedCount}           tone="rose" />
      </div>

      {/* Two-column body */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[340px_1fr] min-h-0">
        {/* Active passes panel */}
        <aside className="border-r border-white/5 bg-slate-900/40 overflow-y-auto">
          <div className="px-5 py-4 sticky top-0 bg-slate-900/60 backdrop-blur border-b border-white/5">
            <p className="text-[11px] uppercase tracking-[0.2em] text-emerald-300/80">Active passes</p>
            <p className="text-xs text-slate-400 mt-0.5">Currently valid · auto-refreshes</p>
          </div>
          {passesLoading ? (
            <div className="p-6 text-sm text-slate-500 flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading passes…
            </div>
          ) : activePasses.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">
              No passes are active right now.
            </div>
          ) : (
            <ul className="divide-y divide-white/5">
              {activePasses.map((pass) => (
                <li key={pass.id} className="px-5 py-3.5">
                  <p className="text-sm font-semibold text-slate-100">{pass.label}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Unit <span className="font-mono text-slate-200">{pass.unit_number}</span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Until {formatTime(pass.valid_until)} · {new Date(pass.valid_until).toLocaleDateString("en-PH", { month: "short", day: "numeric" })}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </aside>

        {/* Live feed */}
        <main className="overflow-y-auto">
          <div className="px-6 py-4 sticky top-0 bg-slate-950/70 backdrop-blur border-b border-white/5 flex items-center justify-between z-10">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-emerald-300/80">Live entries</p>
              <p className="text-xs text-slate-400 mt-0.5">Newest first · pushes in real time</p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-emerald-300">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
              </span>
              Live
            </span>
          </div>

          {logsLoading ? (
            <div className="p-8 text-sm text-slate-500 flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading log…
            </div>
          ) : logs.length === 0 ? (
            <div className="p-12 text-center">
              <ShieldCheck className="mx-auto h-10 w-10 text-slate-700 mb-3" />
              <p className="text-sm font-medium text-slate-300">No entries yet</p>
              <p className="text-xs text-slate-500 mt-1">
                When a visitor scans a QR pass, their entry will appear here instantly.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-white/5">
              {logs.map((row) => {
                const isNew = row.id === flashId;
                const denied = row.pass_status_at_entry !== "valid";
                return (
                  <li
                    key={row.id}
                    className={`px-6 py-4 flex items-start gap-4 transition-colors duration-700 ${
                      isNew ? "bg-emerald-500/10 ring-1 ring-emerald-500/30" : "hover:bg-white/[0.02]"
                    }`}
                  >
                    <div
                      className={`shrink-0 mt-1 h-9 w-9 rounded-full flex items-center justify-center border ${
                        denied
                          ? "bg-rose-500/15 border-rose-500/40 text-rose-300"
                          : "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                      }`}
                    >
                      {denied ? <AlertTriangle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-slate-100 truncate">{row.visitor_name}</p>
                        <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded border border-white/10 text-slate-300">
                          {PURPOSE_LABEL[row.purpose] ?? row.purpose}
                        </span>
                        <StatusPill status={row.pass_status_at_entry} />
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Unit <span className="font-mono text-slate-200">{row.unit_number}</span>
                        {row.visitor_passes?.label && (
                          <> · Pass: <span className="text-slate-300">{row.visitor_passes.label}</span></>
                        )}
                        {row.vehicle_plate && (
                          <> · Plate <span className="font-mono text-slate-200">{row.vehicle_plate}</span></>
                        )}
                        {row.phone && <> · {row.phone}</>}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-sm text-slate-200 tabular-nums">{formatTime(row.entered_at)}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">{formatDate(row.entered_at).split(",")[0]}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </main>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, tone }) {
  const tones = {
    indigo:  "bg-indigo-500/10 border-indigo-500/30 text-indigo-300",
    emerald: "bg-emerald-500/10 border-emerald-500/30 text-emerald-300",
    rose:    "bg-rose-500/10 border-rose-500/30 text-rose-300",
  };
  return (
    <div className={`rounded-xl border px-4 py-3 flex items-center gap-3 ${tones[tone] ?? tones.indigo}`}>
      <Icon className="h-5 w-5" />
      <div>
        <p className="text-2xl font-bold tabular-nums">{value}</p>
        <p className="text-[10px] uppercase tracking-[0.18em] opacity-80">{label}</p>
      </div>
    </div>
  );
}
