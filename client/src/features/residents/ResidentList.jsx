import { useDeferredValue, useState } from "react";
import { KeyRound, Plus, UserX, Users } from "lucide-react";
import { AppShell } from "../../components/layout/AppShell";
import { Avatar } from "../../components/ui/Avatar";
import { Badge, StatusBadge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input, Select } from "../../components/ui/Form";
import { Pagination } from "../../components/ui/Pagination";
import { EmptyState, ErrorState, ListSkeleton } from "../../components/ui/States";
import { usePageClamp } from "../../components/ui/usePageClamp";
import { Table, TBody, Td, Th, THead, Tr } from "../../components/ui/Table";
import { formatPHP } from "../../lib/formatters";
import { ResidentAccessModal } from "./ResidentAccessModal";
import { ResidentForm } from "./ResidentForm";
import { useDeactivateResident, useResidents, useResidentStats } from "./useResidents";

const PAGE_SIZE = 20;

export default function ResidentList() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const deferredSearch = useDeferredValue(search.trim());
  const { data: residentsResponse, isLoading, error, refetch } = useResidents({
    search: deferredSearch,
    status,
    page,
    pageSize: PAGE_SIZE,
  });
  usePageClamp(error, page, setPage);
  const { data: stats } = useResidentStats();
  const hasFilters = Boolean(search || status);
  const residents = residentsResponse?.data;
  const { mutate: deactivate } = useDeactivateResident();
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [accessTarget, setAccessTarget] = useState(null);

  const handleEdit = (resident) => {
    setEditTarget(resident);
    setShowForm(true);
  };

  const handleDeactivate = (id) => {
    if (window.confirm("Deactivate this resident? They will no longer receive new invoices.")) {
      deactivate(id);
    }
  };

  const rows = residents ?? [];
  const total = residentsResponse?.count ?? rows.length;

  const portalBadge = (resident) =>
    resident.user_id ? <Badge tone="success">Access ready</Badge> : <Badge tone="warning">No access</Badge>;

  const rowActions = (resident) => (
    <div className="flex items-center justify-end gap-1">
      {!resident.user_id && resident.status === "active" && (
        <Button variant="ghost" size="sm" onClick={() => setAccessTarget(resident)} aria-label={`Create portal access for ${resident.owner_name}`}>
          <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
          Create access
        </Button>
      )}
      <Button variant="secondary" size="sm" onClick={() => handleEdit(resident)} aria-label={`Edit ${resident.owner_name}`}>
        Edit
      </Button>
      {resident.status === "active" ? (
        <Button
          variant="danger"
          size="icon"
          onClick={() => handleDeactivate(resident.id)}
          title="Deactivate resident"
          aria-label={`Deactivate ${resident.owner_name}`}
        >
          <UserX className="h-4 w-4" aria-hidden="true" />
        </Button>
      ) : (
        <span className="w-8" />
      )}
    </div>
  );

  const addResident = () => {
    setEditTarget(null);
    setShowForm(true);
  };

  const headerActions = (
    <Button onClick={addResident}>
      <Plus className="h-4 w-4" aria-hidden="true" />
      Add resident
    </Button>
  );

  return (
    <AppShell
      title="Residents"
      subtitle="Maintain the resident roster, dues assignments, and account access from a single directory."
      actions={headerActions}
    >
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-5">
          <h2 className="text-sm font-semibold text-slate-900">Directory</h2>
          <p className="text-[13px] text-slate-500">
            {stats ? `${stats.total} residents · ${stats.active} active · ${stats.withAccess} with portal access` : ""}
          </p>
        </div>
        <div className="flex flex-col gap-2 border-b border-slate-200 p-3 sm:flex-row sm:px-5">
          <Input
            type="search"
            aria-label="Search residents"
            placeholder="Search name, unit or email…"
            className="sm:max-w-xs"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
          <Select
            aria-label="Filter by resident status"
            wrapperClassName="sm:w-44"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
        </div>

        {isLoading ? (
          <ListSkeleton rows={6} label="Loading residents" />
        ) : error ? (
          <ErrorState title="Could not load residents" error={error} onRetry={refetch} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Users}
            title={hasFilters ? "No matching residents" : "No residents yet"}
            description={hasFilters ? "Try a different search or status." : 'Click "Add resident" to get started.'}
          />
        ) : (
          <>
            <ul className="divide-y divide-slate-100 md:hidden">
              {rows.map((resident) => (
                <li key={resident.id} className="space-y-3 px-4 py-4">
                  <div className="flex items-start gap-3">
                    <Avatar name={resident.owner_name} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">{resident.owner_name}</p>
                      <p className="text-xs text-slate-500">
                        Unit {resident.unit_number} · {formatPHP(resident.monthly_dues)}/month
                      </p>
                      {resident.email && <p className="truncate text-xs text-slate-500">{resident.email}</p>}
                      {resident.phone && <p className="text-xs text-slate-500">{resident.phone}</p>}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={resident.status} />
                      {portalBadge(resident)}
                    </div>
                    <div className="ml-auto">{rowActions(resident)}</div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="hidden md:block">
              <Table>
                <THead>
                  <tr>
                    <Th>Resident</Th>
                    <Th className="hidden xl:table-cell">Contact</Th>
                    <Th className="text-right">Monthly dues</Th>
                    <Th>Status</Th>
                    <Th className="hidden lg:table-cell">Portal access</Th>
                    <Th className="text-right">Actions</Th>
                  </tr>
                </THead>
                <TBody>
                  {rows.map((resident) => (
                    <Tr key={resident.id}>
                      <Td>
                        <div className="flex items-center gap-3">
                          <Avatar name={resident.owner_name} />
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900">{resident.owner_name}</p>
                            <p className="text-xs text-slate-500">Unit {resident.unit_number}</p>
                            {resident.email && <p className="break-all text-xs text-slate-500 xl:hidden">{resident.email}</p>}
                          </div>
                        </div>
                      </Td>
                      <Td className="hidden xl:table-cell">
                        <p className="text-slate-700">{resident.email ?? <span className="text-slate-500">No email</span>}</p>
                        <p className="text-xs text-slate-500">{resident.phone ?? "—"}</p>
                      </Td>
                      <Td className="whitespace-nowrap text-right font-medium tabular-nums text-slate-900">
                        {formatPHP(resident.monthly_dues)}
                      </Td>
                      <Td>
                        <StatusBadge status={resident.status} />
                      </Td>
                      <Td className="hidden lg:table-cell">{portalBadge(resident)}</Td>
                      <Td>{rowActions(resident)}</Td>
                    </Tr>
                  ))}
                </TBody>
              </Table>
            </div>
          </>
        )}
        {residents && <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} noun="residents" />}
      </Card>

      <ResidentForm
        key={editTarget?.id ?? (showForm ? "resident-new-open" : "resident-form-closed")}
        open={showForm}
        onClose={() => {
          setShowForm(false);
          setEditTarget(null);
        }}
        resident={editTarget}
      />
      <ResidentAccessModal
        key={accessTarget?.id ?? "resident-access-closed"}
        open={!!accessTarget}
        onClose={() => setAccessTarget(null)}
        resident={accessTarget}
      />
    </AppShell>
  );
}
