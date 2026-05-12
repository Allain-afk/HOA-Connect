import { useState } from "react";
import { KeyRound, Plus, UserX } from "lucide-react";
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
import { formatPHP } from "../../lib/formatters";
import { ResidentAccessModal } from "./ResidentAccessModal";
import { ResidentForm } from "./ResidentForm";
import { useDeactivateResident, useResidents } from "./useResidents";

export default function ResidentList() {
  const { data: residentsResponse, isLoading } = useResidents();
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

  const activeCount = residents ? residents.filter((resident) => resident.status === "active").length : 0;
  const accessReadyCount = residents ? residents.filter((resident) => resident.user_id).length : 0;

  const headerActions = (
    <Button size="sm" onClick={() => { setEditTarget(null); setShowForm(true); }}>
      <Plus className="h-4 w-4" />
      Add Resident
    </Button>
  );

  return (
    <AppShell
      title="Residents"
      subtitle="Maintain the resident roster, dues assignments, and account access from a single directory."
      actions={headerActions}
    >
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          {residents ? `${activeCount} active residents, ${accessReadyCount} with portal access` : ""}
        </p>

        {/* ── MOBILE: card list ─────────────────────────────────────── */}
        <div className="space-y-3 sm:hidden">
          {isLoading ? (
            [...Array(4)].map((_, index) => (
              <Skeleton key={index} className="h-32 w-full rounded-2xl" />
            ))
          ) : (residents ?? []).length === 0 ? (
            <Card className="border-primary-100/60 shadow-sm">
              <CardContent className="p-0">
                <EmptyState title="No residents yet" description='Click "Add Resident" to get started.' />
              </CardContent>
            </Card>
          ) : (
            (residents ?? []).map((resident) => (
              <Card key={resident.id} className="overflow-hidden border-primary-100/60 shadow-sm">
                <CardContent className="space-y-3 p-4">
                  {/* Header: avatar + name + status */}
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-blue-600 to-blue-700 text-sm font-bold text-white shadow-sm ring-2 ring-white">
                      {resident.owner_name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {resident.owner_name}
                      </p>
                      <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                        Unit {resident.unit_number}
                      </p>
                    </div>
                    <Badge status={resident.status} />
                  </div>

                  {/* Contact + dues */}
                  <div className="space-y-1 border-t border-primary-100/50 pt-3 text-xs">
                    {resident.email && (
                      <p className="truncate text-foreground">{resident.email}</p>
                    )}
                    {resident.phone && (
                      <p className="text-muted-foreground">{resident.phone}</p>
                    )}
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                        Monthly dues
                      </span>
                      <span className="text-sm font-semibold text-foreground">
                        {formatPHP(resident.monthly_dues)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                        Portal
                      </span>
                      {resident.user_id ? (
                        <Badge
                          label="Access Ready"
                          className="border border-emerald-200 bg-emerald-100 text-emerald-800"
                        />
                      ) : (
                        <Badge
                          label="No Access"
                          className="border border-amber-200 bg-amber-50 text-amber-800"
                        />
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 border-t border-primary-100/50 pt-3">
                    {!resident.user_id && resident.status === "active" && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 flex-1 border-amber-200 bg-amber-50 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                        onClick={() => setAccessTarget(resident)}
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        Create Access
                      </Button>
                    )}
                    <Button
                      variant="blue-soft"
                      size="sm"
                      className="h-8 flex-1 text-xs font-semibold"
                      onClick={() => handleEdit(resident)}
                    >
                      Edit
                    </Button>
                    {resident.status === "active" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 shrink-0 p-0 text-destructive hover:bg-red-50 hover:text-destructive"
                        onClick={() => handleDeactivate(resident.id)}
                        title="Deactivate Resident"
                      >
                        <UserX className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* ── TABLET / DESKTOP: table ───────────────────────────────── */}
        <Card className="hidden overflow-hidden border-primary-100/60 shadow-sm sm:block">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="space-y-3 p-5">
                {[...Array(5)].map((_, index) => (
                  <Skeleton key={index} className="h-14 w-full rounded-lg" />
                ))}
              </div>
            ) : (
              <Table>
                <TableHeader className="bg-primary-50/50">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-6 font-semibold text-primary-800">Resident</TableHead>
                    <TableHead className="font-semibold text-primary-800">Contact</TableHead>
                    <TableHead className="hidden font-semibold text-primary-800 md:table-cell">Monthly Dues</TableHead>
                    <TableHead className="hidden font-semibold text-primary-800 lg:table-cell">Status</TableHead>
                    <TableHead className="hidden font-semibold text-primary-800 xl:table-cell">Portal Access</TableHead>
                    <TableHead className="pr-6 text-right font-semibold text-primary-800">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-primary-100/50">
                  {(residents ?? []).length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6}>
                        <EmptyState title="No residents yet" description='Click "Add Resident" to get started.' />
                      </TableCell>
                    </TableRow>
                  ) : (
                    (residents ?? []).map((resident) => (
                      <TableRow key={resident.id} className="group transition-colors hover:bg-primary-50/30">
                        <TableCell className="pl-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-blue-600 to-blue-700 text-xs font-bold text-white shadow-sm ring-2 ring-white">
                              {resident.owner_name.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-foreground transition-colors group-hover:text-primary-700">
                                {resident.owner_name}
                              </p>
                              <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                                Unit {resident.unit_number}
                              </p>
                              {/* Inline status + dues for sm/md (before they get their own columns) */}
                              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 lg:hidden">
                                <Badge status={resident.status} />
                                <span className="text-[11px] font-semibold text-foreground md:hidden">
                                  {formatPHP(resident.monthly_dues)}
                                </span>
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="py-4">
                          <div className="min-w-0 space-y-0.5">
                            <p className="truncate text-sm text-foreground">
                              {resident.email ?? <span className="text-xs italic text-muted-foreground">No email</span>}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">{resident.phone ?? "-"}</p>
                          </div>
                        </TableCell>
                        <TableCell className="hidden py-4 font-semibold text-foreground md:table-cell">
                          {formatPHP(resident.monthly_dues)}
                        </TableCell>
                        <TableCell className="hidden py-4 lg:table-cell">
                          <Badge status={resident.status} />
                        </TableCell>
                        <TableCell className="hidden py-4 xl:table-cell">
                          {resident.user_id ? (
                            <Badge
                              label="Access Ready"
                              className="border border-emerald-200 bg-emerald-100 text-emerald-800"
                            />
                          ) : (
                            <Badge
                              label="No Access"
                              className="border border-amber-200 bg-amber-50 text-amber-800"
                            />
                          )}
                        </TableCell>
                        <TableCell className="pr-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {!resident.user_id && resident.status === "active" && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 border-amber-200 bg-amber-50 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                                onClick={() => setAccessTarget(resident)}
                              >
                                <KeyRound className="h-3.5 w-3.5" />
                                Create Access
                              </Button>
                            )}
                            <Button
                              variant="blue-soft"
                              size="sm"
                              className="h-7 text-xs font-semibold"
                              onClick={() => handleEdit(resident)}
                            >
                              Edit
                            </Button>
                            {resident.status === "active" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 p-0 text-destructive hover:bg-red-50 hover:text-destructive"
                                onClick={() => handleDeactivate(resident.id)}
                                title="Deactivate Resident"
                              >
                                <UserX className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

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
