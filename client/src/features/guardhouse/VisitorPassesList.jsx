import { useState } from "react";
import { Plus, Copy, Ban, RefreshCw, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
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
import { buildPayLink } from "../../lib/payLink";
import { useVisitorPasses, useRevokeVisitorPass } from "./useVisitorPasses";
import { CreateVisitorPassModal } from "./CreateVisitorPassModal";

function visitLink(token) {
  if (!token) return null;
  const sample = buildPayLink("PLACEHOLDER");
  if (!sample) return null;
  return sample.replace("/pay/PLACEHOLDER", `/visit/${token}`);
}

function passEffectiveStatus(pass, now = new Date()) {
  if (pass.status === "revoked") return "revoked";
  if (new Date(pass.valid_until) < now) return "expired";
  if (new Date(pass.valid_from) > now) return "scheduled";
  return "active";
}

function StatusBadge({ status }) {
  const map = {
    active:    { variant: "default",     label: "Active" },
    scheduled: { variant: "outline",     label: "Scheduled" },
    expired:   { variant: "secondary",   label: "Expired" },
    revoked:   { variant: "destructive", label: "Revoked" },
  };
  const meta = map[status] ?? map.active;
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

function formatDateTime(iso) {
  return new Date(iso).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });
}

export default function VisitorPassesList() {
  const [showCreate, setShowCreate] = useState(false);
  const { data, isLoading, refetch, isFetching } = useVisitorPasses();
  const { mutate: revoke, isPending: isRevoking } = useRevokeVisitorPass();

  async function copyLink(pass) {
    const url = visitLink(pass.access_token);
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Visit link copied", { description: url });
    } catch {
      toast.info("Visit link", { description: url });
    }
  }

  function handleRevoke(pass) {
    if (!window.confirm(`Revoke pass "${pass.label}"? Anyone who tries to scan it after revocation will be denied.`)) return;
    revoke(pass.id);
  }

  const passes = data?.data ?? [];

  return (
    <AppShell
      title="Visitor passes"
      subtitle="Generate QR codes for guests, deliveries, and events"
      actions={
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setShowCreate(true)}>
            <Plus className="h-4 w-4" />
            New pass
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
              <Skeleton className="h-10 w-full" />
            </div>
          ) : passes.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title="No visitor passes yet"
              description='Click "New pass" to issue a time-bounded QR code for a guest, delivery, or event.'
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pass</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>Valid window</TableHead>
                  <TableHead>Uses</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {passes.map((pass) => {
                  const eff = passEffectiveStatus(pass);
                  const canRevoke = pass.status === "active" && eff !== "expired";
                  return (
                    <TableRow key={pass.id}>
                      <TableCell>
                        <div className="font-medium text-slate-900">{pass.label}</div>
                        <div className="text-xs text-muted-foreground font-mono">
                          {pass.access_token.slice(0, 8).toUpperCase()}…
                        </div>
                      </TableCell>
                      <TableCell className="font-mono">{pass.unit_number}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        <div>{formatDateTime(pass.valid_from)}</div>
                        <div>→ {formatDateTime(pass.valid_until)}</div>
                      </TableCell>
                      <TableCell className="text-sm">
                        {pass.max_uses == null ? <span className="text-muted-foreground">∞</span> : pass.max_uses}
                      </TableCell>
                      <TableCell><StatusBadge status={eff} /></TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="sm" onClick={() => copyLink(pass)}>
                            <Copy className="h-3.5 w-3.5" />
                            Link
                          </Button>
                          {canRevoke && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-red-600 hover:bg-red-50 hover:text-red-700"
                              onClick={() => handleRevoke(pass)}
                              disabled={isRevoking}
                            >
                              <Ban className="h-3.5 w-3.5" />
                              Revoke
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <CreateVisitorPassModal open={showCreate} onClose={() => setShowCreate(false)} />
    </AppShell>
  );
}
