import { useState } from "react";
import { Plus, ShieldCheck, RefreshCw, Power, PowerOff } from "lucide-react";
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
import { useGuardAssignments, useToggleGuardStatus } from "./useGuardAccess";
import { InviteGuardModal } from "./InviteGuardModal";

function formatDateTime(iso) {
  return new Date(iso).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });
}

export default function GuardManagementList() {
  const [showInvite, setShowInvite] = useState(false);
  const { data: guards = [], isLoading, refetch, isFetching } = useGuardAssignments();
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
      subtitle="Provision and manage Guardhouse access"
      actions={
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setShowInvite(true)}>
            <Plus className="h-4 w-4" />
            Invite guard
          </Button>
        </div>
      }
    >
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : guards.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title="No guards yet"
              description='Click "Invite guard" to create a Guardhouse login.'
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Guard</TableHead>
                  <TableHead className="hidden md:table-cell">Provisioned</TableHead>
                  <TableHead className="hidden sm:table-cell">Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {guards.map((guard) => (
                  <TableRow key={guard.user_id}>
                    <TableCell>
                      <div className="min-w-0">
                        <div className="truncate font-medium text-slate-900">{guard.display_name}</div>
                        <div className="font-mono text-xs text-muted-foreground">
                          {guard.user_id.slice(0, 8)}…
                        </div>
                        {/* Mobile-only inline status + provisioned */}
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 sm:hidden">
                          {guard.status === "active" ? (
                            <Badge variant="default">Active</Badge>
                          ) : (
                            <Badge variant="secondary">Inactive</Badge>
                          )}
                          <span className="text-[11px] text-muted-foreground md:hidden">
                            {formatDateTime(guard.created_at)}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-xs text-muted-foreground md:table-cell">
                      {formatDateTime(guard.created_at)}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {guard.status === "active" ? (
                        <Badge variant="default">Active</Badge>
                      ) : (
                        <Badge variant="secondary">Inactive</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggle(guard)}
                        disabled={isToggling}
                        title={guard.status === "active" ? "Deactivate" : "Reactivate"}
                        className={guard.status === "active" ? "text-amber-700 hover:bg-amber-50" : ""}
                      >
                        {guard.status === "active" ? (
                          <><PowerOff className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Deactivate</span></>
                        ) : (
                          <><Power className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Reactivate</span></>
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <InviteGuardModal open={showInvite} onClose={() => setShowInvite(false)} />
    </AppShell>
  );
}
