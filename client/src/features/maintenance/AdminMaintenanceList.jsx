import { useMemo, useState } from "react";
import { Wrench, CheckCircle2, XCircle, Hammer, Inbox, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "../../components/layout/AppShell";
import { StatusBadge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { FilterTabs } from "../../components/ui/FilterTabs";
import { Field, Textarea } from "../../components/ui/Form";
import { Modal, ModalActions } from "../../components/ui/Modal";
import { EmptyState, ErrorState, ListSkeleton } from "../../components/ui/States";
import { Table, TBody, Td, Th, THead, Tr } from "../../components/ui/Table";
import { focusRing } from "../../components/ui/tokens";
import { cn } from "../../lib/utils";
import { useAdminMaintenanceRequests, useUpdateMaintenanceRequest } from "./useMaintenanceRequests";

const STATUS_OPTIONS = [
  { value: "open",        label: "Open",        icon: Inbox },
  { value: "in_progress", label: "In progress", icon: Hammer },
  { value: "resolved",    label: "Resolved",    icon: CheckCircle2 },
  { value: "cancelled",   label: "Cancelled",   icon: XCircle },
];

const STATUS_BY_VALUE = Object.fromEntries(STATUS_OPTIONS.map((s) => [s.value, s]));

const FILTER_TABS = [{ value: "all", label: "All" }, ...STATUS_OPTIONS];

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
    <Modal open={open} onClose={onClose} title="Maintenance request" size="lg">
      <div className="space-y-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <h3 className="min-w-0 break-words text-base font-semibold text-slate-900">{request.title}</h3>
            <StatusBadge status={request.status} />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Submitted {formatDate(request.created_at)}
            {request.updated_at && request.updated_at !== request.created_at
              ? ` · updated ${formatDate(request.updated_at)}`
              : ""}
          </p>
        </div>

        <dl className="divide-y divide-slate-200 rounded-md border border-slate-200 text-sm">
          <div className="px-3 py-2.5">
            <dt className="text-xs font-medium text-slate-500">Requested by</dt>
            <dd className="mt-0.5 font-medium text-slate-900">
              {request.resident?.owner_name ?? "Unknown resident"}
              {request.resident?.unit_number ? ` · Unit ${request.resident.unit_number}` : ""}
            </dd>
            {request.resident?.email && <dd className="break-all text-slate-600">{request.resident.email}</dd>}
            {request.resident?.phone && <dd className="text-slate-600">{request.resident.phone}</dd>}
          </div>
          <div className="px-3 py-2.5">
            <dt className="text-xs font-medium text-slate-500">Details</dt>
            <dd className="mt-0.5 whitespace-pre-wrap break-words leading-relaxed text-slate-800">{request.details}</dd>
          </div>
          {request.preferred_schedule && (
            <div className="px-3 py-2.5">
              <dt className="text-xs font-medium text-slate-500">Preferred schedule</dt>
              <dd className="mt-0.5 text-slate-800">{request.preferred_schedule}</dd>
            </div>
          )}
        </dl>

        <fieldset>
          <legend className="mb-1.5 text-[13px] font-medium text-slate-700">Update status</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {STATUS_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = status === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatus(opt.value)}
                  className={cn(
                    "flex h-9 items-center justify-center gap-1.5 rounded-md border px-2 text-[13px] font-medium transition-colors",
                    focusRing,
                    active
                      ? "border-primary-600 bg-primary-50 text-primary-700"
                      : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </fieldset>

        <Field
          label="Feedback for resident"
          optional
          hint={request.admin_response_at ? `Last response: ${formatDate(request.admin_response_at)}` : undefined}
        >
          <Textarea
            rows={4}
            placeholder="e.g. We've scheduled the plumber for Saturday morning. Please ensure someone is home between 9–11 AM."
            value={response}
            onChange={(e) => setResponse(e.target.value)}
          />
        </Field>

        <ModalActions>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} isLoading={isPending} disabled={!dirty}>
            Save changes
          </Button>
        </ModalActions>
      </div>
    </Modal>
  );
}

export default function AdminMaintenanceList() {
  const { data: requests, isLoading, error, refetch } = useAdminMaintenanceRequests();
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
        <FilterTabs label="Filter by status" options={FILTER_TABS} value={filter} onChange={setFilter} counts={counts} />

        <Card className="overflow-hidden">
          {isLoading ? (
            <ListSkeleton rows={4} label="Loading maintenance requests" />
          ) : error ? (
            <ErrorState title="Could not load maintenance requests" error={error} onRetry={refetch} />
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
              <THead>
                <tr>
                  <Th>Request</Th>
                  <Th className="hidden md:table-cell">Resident</Th>
                  <Th className="hidden xl:table-cell">Submitted</Th>
                  <Th className="hidden sm:table-cell">Status</Th>
                  <Th className="text-right">Action</Th>
                </tr>
              </THead>
              <TBody>
                {filtered.map((r) => (
                  <Tr key={r.id} className="cursor-pointer" onClick={() => setSelectedId(r.id)}>
                    <Td className="w-full max-w-0">
                      <p className="truncate font-medium text-slate-900">{r.title}</p>
                      <p className="truncate text-xs text-slate-500">{r.details}</p>
                      <p className="mt-1 text-xs text-slate-600 md:hidden">
                        {r.resident?.owner_name ?? "—"}
                        {r.resident?.unit_number ? ` · Unit ${r.resident.unit_number}` : ""}
                      </p>
                      <p className="text-xs text-slate-500 xl:hidden">{formatDate(r.created_at)}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <StatusBadge status={r.status} className="sm:hidden" />
                        {r.admin_response && (
                          <span className="inline-flex items-center gap-1 text-xs text-primary-700">
                            <MessageSquare className="h-3 w-3" aria-hidden="true" />
                            Responded
                          </span>
                        )}
                      </div>
                    </Td>
                    <Td className="hidden whitespace-nowrap md:table-cell">
                      <p className="text-slate-900">{r.resident?.owner_name ?? "—"}</p>
                      <p className="text-xs text-slate-500">{r.resident?.unit_number ? `Unit ${r.resident.unit_number}` : ""}</p>
                    </Td>
                    <Td className="hidden whitespace-nowrap text-slate-600 xl:table-cell">{formatDate(r.created_at)}</Td>
                    <Td className="hidden sm:table-cell">
                      <StatusBadge status={r.status} />
                    </Td>
                    <Td className="text-right">
                      <Button
                        size="sm"
                        variant="secondary"
                        aria-label={`Manage request: ${r.title}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedId(r.id);
                        }}
                      >
                        Manage
                      </Button>
                    </Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
          )}
        </Card>
      </div>

      <MaintenanceDetailModal
        key={selected?.id ?? "none"}
        request={selected}
        open={!!selected}
        onClose={() => setSelectedId(null)}
      />
    </AppShell>
  );
}
