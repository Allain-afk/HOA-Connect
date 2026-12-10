import { useDeferredValue, useState } from "react";
import { toast } from "sonner";
import { ClipboardList, Download, RefreshCw } from "lucide-react";
import { AppShell } from "../../components/layout/AppShell";
import { StatusBadge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Field, Input, Select } from "../../components/ui/Form";
import { Pagination } from "../../components/ui/Pagination";
import { EmptyState, ErrorState, ListSkeleton } from "../../components/ui/States";
import { usePageClamp } from "../../components/ui/usePageClamp";
import { Table, TBody, Td, Th, THead, Tr } from "../../components/ui/Table";
import { useAuthStore } from "../../store/authStore";
import { GateQrCard } from "./GateQrCard";
import { fetchVisitorLogs, useVisitorLogPage, useVisitorLogsRealtime } from "./useVisitorLogs";
import { formatLogDateTime as formatDateTime, purposeLabel, visitorCsv } from "./visitorLog";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "valid", label: "Valid (allowed)" },
  { value: "expired", label: "Expired" },
  { value: "revoked", label: "Revoked" },
  { value: "exhausted", label: "Used up" },
];

const PAGE_SIZE = 25;

export default function AdminVisitorLogs() {
  const { profile } = useAuthStore();
  const [filters, setFilters] = useState({ status: "", from: "", to: "", search: "" });
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const search = useDeferredValue(filters.search.trim());
  useVisitorLogsRealtime(profile?.hoa_id);

  // Dates are the admin's local days, from the first minute to the last.
  const query = {
    search,
    status: filters.status,
    from: filters.from ? new Date(`${filters.from}T00:00:00`) : null,
    to: filters.to ? new Date(`${filters.to}T23:59:59.999`) : null,
  };
  const { data, isLoading, error, refetch, isFetching } = useVisitorLogPage({ ...query, page, pageSize: PAGE_SIZE });
  usePageClamp(error, page, setPage);
  const logs = data?.rows ?? [];
  const total = data?.count ?? 0;

  async function downloadCsv() {
    setExporting(true);
    try {
      const rows = await fetchVisitorLogs(profile.hoa_id, query);
      const blob = new Blob([visitorCsv(rows)], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `visitor-log-${new Date().toLocaleDateString("en-CA")}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (exportError) {
      toast.error("Export failed", { description: exportError.message });
    } finally {
      setExporting(false);
    }
  }

  const hasFilters = Object.values(filters).some(Boolean);
  const setFilter = (key) => (event) => {
    setFilters({ ...filters, [key]: event.target.value });
    setPage(1);
  };

  return (
    <AppShell
      title="Visitor Logs"
      subtitle="Tamper-proof audit trail of every gate entry."
      actions={
        <>
          <Button variant="secondary" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} aria-hidden="true" />
            Refresh
          </Button>
          <Button onClick={downloadCsv} disabled={!total} isLoading={exporting}>
            {!exporting && <Download className="h-4 w-4" aria-hidden="true" />}
            Export CSV
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 items-start gap-4 lg:gap-5 2xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="overflow-hidden">
          <div className="grid grid-cols-1 gap-3 border-b border-slate-200 p-4 min-[480px]:grid-cols-2 sm:px-5 xl:grid-cols-4">
            <Field label="Search">
              <Input type="search" value={filters.search} onChange={setFilter("search")} placeholder="Name, unit, plate, pass…" />
            </Field>
            <Field label="Status">
              <Select value={filters.status} onChange={setFilter("status")}>
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </Select>
            </Field>
            <Field label="From">
              <Input type="date" value={filters.from} onChange={setFilter("from")} />
            </Field>
            <Field label="To">
              <Input type="date" value={filters.to} onChange={setFilter("to")} />
            </Field>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-2 sm:px-5">
            <p className="text-xs text-slate-500">Logs are append-only and cannot be edited or deleted from the app.</p>
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={() => {
                setFilters({ status: "", from: "", to: "", search: "" });
                setPage(1);
              }}>
                Clear filters
              </Button>
            )}
          </div>

          {isLoading ? (
            <ListSkeleton rows={4} label="Loading visitor logs" />
          ) : error ? (
            <ErrorState title="Could not load visitor logs" error={error} onRetry={refetch} />
          ) : logs.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title={hasFilters ? "No matching entries" : "No visitor entries yet"}
              description={hasFilters ? "Try widening the date range or clearing filters." : "Check-ins from the gate QR code will appear here."}
            />
          ) : (
            <Table>
              <THead>
                <tr>
                  <Th>Visitor</Th>
                  <Th className="hidden md:table-cell">Time</Th>
                  <Th className="hidden lg:table-cell">Purpose</Th>
                  <Th className="hidden sm:table-cell">Unit</Th>
                  <Th className="hidden xl:table-cell">Pass</Th>
                  <Th className="hidden xl:table-cell">Plate</Th>
                  <Th>Status</Th>
                </tr>
              </THead>
              <TBody>
                {logs.map((row) => (
                  <Tr key={row.id}>
                    <Td>
                      <p className="font-medium text-slate-900">{row.visitor_name}</p>
                      <p className="text-xs text-slate-500 lg:hidden">
                        <span className="sm:hidden">{row.unit_number} · </span>
                        {purposeLabel(row.purpose)}
                      </p>
                      <p className="text-xs text-slate-500 md:hidden">{formatDateTime(row.entered_at)}</p>
                      {row.vehicle_plate && <p className="font-mono text-xs text-slate-500 xl:hidden">{row.vehicle_plate}</p>}
                    </Td>
                    <Td className="hidden whitespace-nowrap text-slate-600 md:table-cell">{formatDateTime(row.entered_at)}</Td>
                    <Td className="hidden text-slate-600 lg:table-cell">{purposeLabel(row.purpose)}</Td>
                    <Td className="hidden whitespace-nowrap font-medium text-slate-700 sm:table-cell">{row.unit_number}</Td>
                    <Td className="hidden text-slate-600 xl:table-cell">{row.visitor_passes?.label ?? "—"}</Td>
                    <Td className="hidden whitespace-nowrap font-mono text-xs text-slate-600 xl:table-cell">{row.vehicle_plate ?? "—"}</Td>
                    <Td><StatusBadge status={row.pass_status_at_entry} /></Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
          )}
          {data && <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} noun="entries" />}
        </Card>

        <aside aria-label="Gate QR code" className="min-w-0 2xl:sticky 2xl:top-20">
          <GateQrCard />
        </aside>
      </div>
    </AppShell>
  );
}
