import { useState } from "react";
import { Plus, ShieldCheck, RefreshCw, Power, PowerOff } from "lucide-react";
import { AppShell } from "../../components/layout/AppShell";
import { Avatar } from "../../components/ui/Avatar";
import { StatusBadge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState, ErrorState, ListSkeleton } from "../../components/ui/States";
import { Table, TBody, Td, Th, THead, Tr } from "../../components/ui/Table";
import { useGuardAssignments, useToggleGuardStatus } from "./useGuardAccess";
import { InviteGuardModal } from "./InviteGuardModal";

function formatDateTime(iso) {
  return new Date(iso).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });
}

export default function GuardManagementList() {
  const [showInvite, setShowInvite] = useState(false);
  const { data: guards = [], isLoading, error, refetch, isFetching } = useGuardAssignments();
  const { mutate: toggleStatus, isPending: isToggling } = useToggleGuardStatus();

  function handleToggle(guard) {
    const next = guard.status === "active" ? "inactive" : "active";
    if (
      next === "inactive" &&
      !window.confirm(`Deactivate ${guard.display_name}? They'll lose access to the Guardhouse view immediately.`)
    ) {
      return;
    }
    toggleStatus({ userId: guard.user_id, status: next });
  }

  return (
    <AppShell
      title="Guards"
      subtitle="Provision and manage Guardhouse access."
      actions={
        <>
          <Button variant="secondary" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} aria-hidden="true" />
            Refresh
          </Button>
          <Button onClick={() => setShowInvite(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Invite guard
          </Button>
        </>
      }
    >
      <Card className="overflow-hidden">
        {isLoading ? (
          <ListSkeleton rows={3} label="Loading guards" />
        ) : error ? (
          <ErrorState title="Could not load guards" error={error} onRetry={refetch} />
        ) : guards.length === 0 ? (
          <EmptyState icon={ShieldCheck} title="No guards yet" description='Click "Invite guard" to create a Guardhouse login.' />
        ) : (
          <Table>
            <THead>
              <tr>
                <Th>Guard</Th>
                <Th className="hidden md:table-cell">Provisioned</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </THead>
            <TBody>
              {guards.map((guard) => {
                const active = guard.status === "active";
                return (
                  <Tr key={guard.user_id}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <Avatar name={guard.display_name} className="hidden min-[400px]:flex" />
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900">{guard.display_name}</p>
                          <p className="font-mono text-xs text-slate-500">{guard.user_id.slice(0, 8)}…</p>
                          <p className="text-xs text-slate-500 md:hidden">{formatDateTime(guard.created_at)}</p>
                        </div>
                      </div>
                    </Td>
                    <Td className="hidden whitespace-nowrap text-slate-600 md:table-cell">{formatDateTime(guard.created_at)}</Td>
                    <Td><StatusBadge status={guard.status} /></Td>
                    <Td className="text-right">
                      <Button
                        variant={active ? "danger" : "secondary"}
                        size="sm"
                        onClick={() => handleToggle(guard)}
                        disabled={isToggling}
                        aria-label={`${active ? "Deactivate" : "Reactivate"} ${guard.display_name}`}
                      >
                        {active ? <PowerOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Power className="h-3.5 w-3.5" aria-hidden="true" />}
                        <span className="hidden sm:inline">{active ? "Deactivate" : "Reactivate"}</span>
                      </Button>
                    </Td>
                  </Tr>
                );
              })}
            </TBody>
          </Table>
        )}
      </Card>

      <InviteGuardModal open={showInvite} onClose={() => setShowInvite(false)} />
    </AppShell>
  );
}
