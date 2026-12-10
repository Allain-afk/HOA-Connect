import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, RefreshCw, Filter } from "lucide-react";
import { AppShell } from "../../components/layout/AppShell";
import { Card, CardContent } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import {
  EmptyState,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/Table";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";
import { GateQrCard } from "./GateQrCard";

const PURPOSE_LABEL = {
  delivery: "Delivery",
  meeting:  "Meeting",
  guest:    "Guest",
  service:  "Service",
  other:    "Other",
};

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "valid", label: "Valid (allowed)" },
  { value: "expired", label: "Expired" },
  { value: "revoked", label: "Revoked" },
  { value: "exhausted", label: "Used up" },
];

function formatDateTime(iso) {
  return new Date(iso).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });
}

function StatusBadge({ status }) {
  const map = {
    valid:     { variant: "default",     label: "Allowed" },
    expired:   { variant: "secondary",   label: "Expired" },
    revoked:   { variant: "destructive", label: "Revoked" },
    exhausted: { variant: "outline",     label: "Used up" },
  };
  const meta = map[status] ?? map.valid;
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

function toCsv(rows) {
  const header = ["entered_at","visitor_name","purpose","unit_number","vehicle_plate","phone","status","pass_label","log_id"];
  const escape = (val) => {
    if (val == null) return "";
    const s = String(val);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = rows.map((row) => [
    row.entered_at,
    row.visitor_name,
    row.purpose,
    row.unit_number,
    row.vehicle_plate ?? "",
    row.phone ?? "",
    row.pass_status_at_entry,
    row.visitor_passes?.label ?? "",
    row.id,
  ].map(escape).join(","));
  return [header.join(","), ...lines].join("\n");
}

export default function AdminVisitorLogs() {
  const { profile } = useAuthStore();
  const [filters, setFilters] = useState({ status: "", from: "", to: "", search: "" });

  const { data: logs = [], isLoading, refetch, isFetching } = useQuery({
    queryKey: ["admin-visitor-logs", profile?.hoa_id, filters],
    queryFn: async () => {
      let query = supabase
        .from("visitor_logs")
        .select("*, visitor_passes!visitor_logs_pass_id_fkey(label, unit_number)")
        .eq("hoa_id", profile.hoa_id)
        .order("entered_at", { ascending: false })
        .limit(500);

      if (filters.status) query = query.eq("pass_status_at_entry", filters.status);
      if (filters.from) query = query.gte("entered_at", new Date(filters.from).toISOString());
      if (filters.to) {
        const to = new Date(filters.to);
        to.setHours(23, 59, 59, 999);
        query = query.lte("entered_at", to.toISOString());
      }
      const { data, error } = await query;
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!profile?.hoa_id,
  });

  const filteredLogs = useMemo(() => {
    if (!filters.search) return logs;
    const needle = filters.search.toLowerCase();
    return logs.filter((row) =>
      [row.visitor_name, row.unit_number, row.vehicle_plate, row.visitor_passes?.label]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(needle))
    );
  }, [logs, filters.search]);

  function downloadCsv() {
    const blob = new Blob([toCsv(filteredLogs)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `visitor-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AppShell
      title="Visitor logs"
      subtitle="Tamper-proof audit trail of every gate entry"
      actions={
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={downloadCsv} disabled={!filteredLogs.length}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-4 items-start">
        <div className="space-y-4 min-w-0">
        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <Field label="Search">
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  placeholder="Name, unit, plate, pass…"
                />
              </Field>
              <Field label="Status">
                <select
                  value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="From">
                <input
                  type="date"
                  value={filters.from}
                  onChange={(e) => setFilters({ ...filters, from: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </Field>
              <Field label="To">
                <input
                  type="date"
                  value={filters.to}
                  onChange={(e) => setFilters({ ...filters, to: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </Field>
            </div>
            <p className="text-[11px] text-muted-foreground mt-3 flex items-center gap-1.5">
              <Filter className="h-3 w-3" />
              {filteredLogs.length} of {logs.length} entries · logs are append-only and cannot be edited or deleted from the app.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : filteredLogs.length === 0 ? (
              <EmptyState
                title="No matching entries"
                description="Try widening the date range or clearing filters."
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="hidden whitespace-nowrap md:table-cell">Time</TableHead>
                    <TableHead>Visitor</TableHead>
                    <TableHead className="hidden lg:table-cell">Purpose</TableHead>
                    <TableHead className="hidden sm:table-cell">Unit</TableHead>
                    <TableHead className="hidden xl:table-cell">Pass</TableHead>
                    <TableHead className="hidden lg:table-cell">Plate</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="hidden whitespace-nowrap text-xs text-muted-foreground md:table-cell">
                        {formatDateTime(row.entered_at)}
                      </TableCell>
                      <TableCell className="font-medium">
                        <div className="min-w-0">
                          <p className="truncate">{row.visitor_name}</p>
                          {/* Mobile-only inline metadata */}
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground sm:hidden">
                            <span className="font-mono">{row.unit_number}</span>
                            <span>·</span>
                            <span>{PURPOSE_LABEL[row.purpose] ?? row.purpose}</span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-muted-foreground md:hidden">
                            {formatDateTime(row.entered_at)}
                          </p>
                          {row.vehicle_plate && (
                            <p className="font-mono text-[11px] text-muted-foreground lg:hidden">
                              {row.vehicle_plate}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="hidden text-sm lg:table-cell">{PURPOSE_LABEL[row.purpose] ?? row.purpose}</TableCell>
                      <TableCell className="hidden font-mono sm:table-cell">{row.unit_number}</TableCell>
                      <TableCell className="hidden text-sm text-muted-foreground xl:table-cell">
                        {row.visitor_passes?.label ?? "—"}
                      </TableCell>
                      <TableCell className="hidden font-mono text-sm lg:table-cell">{row.vehicle_plate ?? "—"}</TableCell>
                      <TableCell><StatusBadge status={row.pass_status_at_entry} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
        </div>

        <aside className="lg:sticky lg:top-24">
          <GateQrCard size="md" />
        </aside>
      </div>
    </AppShell>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">{label}</span>
      {children}
    </label>
  );
}
