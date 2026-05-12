import { useEffect, useMemo, useState } from "react";
import { Wrench, Clock, CheckCircle2, XCircle, MessageSquare, Hammer, Inbox } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "../../components/layout/AppShell";
import { Card, CardContent } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { Textarea, FormField } from "../../components/ui/Form";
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
import { cn } from "../../lib/utils";
import { useAdminMaintenanceRequests, useUpdateMaintenanceRequest } from "./useMaintenanceRequests";

const STATUS_OPTIONS = [
  { value: "open",        label: "Open",        icon: Inbox,        color: "bg-amber-100 text-amber-800 border-amber-200" },
  { value: "in_progress", label: "In Progress", icon: Hammer,       color: "bg-blue-100 text-blue-800 border-blue-200" },
  { value: "resolved",    label: "Resolved",    icon: CheckCircle2, color: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  { value: "cancelled",   label: "Cancelled",   icon: XCircle,      color: "bg-slate-100 text-slate-600 border-slate-200" },
];

const STATUS_BY_VALUE = Object.fromEntries(STATUS_OPTIONS.map((s) => [s.value, s]));

const FILTER_TABS = [
  { value: "all",         label: "All" },
  { value: "open",        label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "resolved",    label: "Resolved" },
  { value: "cancelled",   label: "Cancelled" },
];

function StatusBadge({ status }) {
  const meta = STATUS_BY_VALUE[status] ?? STATUS_OPTIONS[0];
  const Icon = meta.icon;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium", meta.color)}>
      <Icon className="h-3 w-3" />
      {meta.label}
    </span>
  );
}

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function MaintenanceDetailModal({ request, open, onClose }) {
  const { mutateAsync, isPending } = useUpdateMaintenanceRequest();
  const [status, setStatus] = useState(request?.status ?? "open");
  const [response, setResponse] = useState(request?.admin_response ?? "");

  // Reset form when modal opens for a different request
  useEffect(() => {
    if (request) {
      setStatus(request.status ?? "open");
      setResponse(request.admin_response ?? "");
    }
  }, [request?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!request) return null;

  const dirty =
    status !== request.status ||
    (response ?? "").trim() !== (request.admin_response ?? "").trim();

  const handleSave = async () => {
    try {
      await mutateAsync({ id: request.id, status, response });
      toast.success("Request updated", {
        description: `Marked as ${STATUS_BY_VALUE[status]?.label ?? status}`,
      });
      onClose();
    } catch (err) {
      toast.error("Could not update request", { description: err.message });
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Maintenance Request" size="lg">
      <div className="space-y-5">
        {/* Header */}
        <div>
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-lg font-semibold text-foreground leading-tight">{request.title}</h3>
            <StatusBadge status={request.status} />
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Submitted {formatDate(request.created_at)}
            {request.updated_at && request.updated_at !== request.created_at
              ? ` · updated ${formatDate(request.updated_at)}`
              : ""}
          </p>
        </div>

        {/* Resident info */}
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Requested by</p>
          <p className="mt-1 text-sm font-semibold text-foreground">
            {request.resident?.owner_name ?? "Unknown resident"}
            {request.resident?.unit_number ? ` · Unit ${request.resident.unit_number}` : ""}
          </p>
          <div className="mt-1 text-xs text-muted-foreground space-y-0.5">
            {request.resident?.email && <p>{request.resident.email}</p>}
            {request.resident?.phone && <p>{request.resident.phone}</p>}
          </div>
        </div>

        {/* Details */}
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">Details</p>
          <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{request.details}</p>
        </div>

        {request.preferred_schedule && (
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">Preferred schedule</p>
            <p className="text-sm text-foreground">{request.preferred_schedule}</p>
          </div>
        )}

        {/* Status selector */}
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-2">Update status</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {STATUS_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = status === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStatus(opt.value)}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-all",
                    active
                      ? `${opt.color} ring-2 ring-offset-1 ring-primary-300 shadow-sm`
                      : "bg-white border-slate-200 text-muted-foreground hover:border-primary-200 hover:bg-primary-50/40"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Feedback */}
        <FormField
          label={
            <span className="flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5" />
              Feedback for resident
              <span className="text-[10px] font-normal text-muted-foreground">(optional)</span>
            </span>
          }
        >
          <Textarea
            rows={4}
            placeholder="e.g. We've scheduled the plumber for Saturday morning. Please ensure someone is home between 9–11 AM."
            value={response}
            onChange={(e) => setResponse(e.target.value)}
          />
        </FormField>

        {request.admin_response_at && (
          <p className="text-[11px] text-muted-foreground -mt-3">
            Last response: {formatDate(request.admin_response_at)}
          </p>
        )}

        {/* Footer actions */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} isLoading={isPending} disabled={!dirty}>
            Save changes
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export default function AdminMaintenanceList() {
  const { data: requests, isLoading, error } = useAdminMaintenanceRequests();
  const [filter, setFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(null);

  const filtered = useMemo(() => {
    if (!requests) return [];
    if (filter === "all") return requests;
    return requests.filter((r) => r.status === filter);
  }, [requests, filter]);

  const counts = useMemo(() => {
    const c = { all: requests?.length ?? 0, open: 0, in_progress: 0, resolved: 0, cancelled: 0 };
    requests?.forEach((r) => {
      c[r.status] = (c[r.status] ?? 0) + 1;
    });
    return c;
  }, [requests]);

  const selected = filtered.find((r) => r.id === selectedId) ?? requests?.find((r) => r.id === selectedId);

  return (
    <AppShell
      title="Maintenance Requests"
      subtitle="Review repair tickets from residents and respond with status updates and feedback."
    >
      <div className="space-y-4">
        {/* Filter tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.value;
            const count = counts[tab.value] ?? 0;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setFilter(tab.value)}
                className={cn(
                  "inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all",
                  active
                    ? "bg-primary-600 text-white border-primary-600 shadow-blue-sm"
                    : "bg-white text-muted-foreground border-border hover:border-primary-200 hover:text-foreground"
                )}
              >
                {tab.label}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-px text-[10px] font-semibold",
                    active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <Card className="overflow-hidden border-primary-100/60 shadow-sm">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="space-y-3 p-5">
                {[...Array(4)].map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full rounded-lg" />
                ))}
              </div>
            ) : error ? (
              <div className="m-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <p className="font-semibold">Could not load maintenance requests</p>
                <p className="mt-1 text-xs">{error.message}</p>
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={Wrench}
                title="No maintenance requests"
                description={
                  filter === "all"
                    ? "When residents submit requests through the portal, they'll appear here."
                    : `No requests in "${FILTER_TABS.find((t) => t.value === filter)?.label}" right now.`
                }
              />
            ) : (
              <Table>
                <TableHeader className="bg-primary-50/50">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-4 font-semibold text-primary-800 sm:pl-6">Request</TableHead>
                    <TableHead className="hidden font-semibold text-primary-800 sm:table-cell">Resident</TableHead>
                    <TableHead className="hidden font-semibold text-primary-800 lg:table-cell">Submitted</TableHead>
                    <TableHead className="hidden font-semibold text-primary-800 md:table-cell">Status</TableHead>
                    <TableHead className="pr-4 text-right font-semibold text-primary-800 sm:pr-6">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((r) => (
                    <TableRow
                      key={r.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedId(r.id)}
                    >
                      <TableCell className="pl-4 sm:pl-6">
                        <div className="min-w-0">
                          <div className="flex items-start justify-between gap-2 md:block">
                            <p className="truncate font-medium text-foreground">{r.title}</p>
                            <div className="md:hidden">
                              <StatusBadge status={r.status} />
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5 max-w-md">
                            {r.details}
                          </p>
                          {/* Mobile-only inline resident + date */}
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 sm:hidden">
                            <p className="text-[11px] font-medium text-foreground">
                              {r.resident?.owner_name ?? "—"}
                              {r.resident?.unit_number ? ` · Unit ${r.resident.unit_number}` : ""}
                            </p>
                          </div>
                          <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground lg:hidden">
                            <Clock className="h-3 w-3" />
                            {formatDate(r.created_at)}
                          </p>
                          {r.admin_response && (
                            <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-primary-700">
                              <MessageSquare className="h-3 w-3" />
                              Responded
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <p className="text-sm text-foreground">{r.resident?.owner_name ?? "—"}</p>
                        <p className="text-xs text-muted-foreground">
                          {r.resident?.unit_number ? `Unit ${r.resident.unit_number}` : ""}
                        </p>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <p className="text-xs text-muted-foreground inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDate(r.created_at)}
                        </p>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <StatusBadge status={r.status} />
                      </TableCell>
                      <TableCell className="pr-4 text-right sm:pr-6">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(r.id);
                          }}
                        >
                          Manage
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <MaintenanceDetailModal
        request={selected}
        open={!!selected}
        onClose={() => setSelectedId(null)}
      />
    </AppShell>
  );
}
