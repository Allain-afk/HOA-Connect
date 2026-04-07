import { useState } from "react";
import { Plus, UserX, Key } from "lucide-react";
import { AppShell } from "../../components/layout/AppShell";
import { Button } from "../../components/ui/Button";
import { Card, CardContent } from "../../components/ui/Card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, EmptyState, Skeleton } from "../../components/ui/Table";
import { Badge } from "../../components/ui/Badge";
import { useResidents, useDeactivateResident } from "./useResidents";
import { formatPHP, formatDate } from "../../lib/formatters";
import { ResidentForm } from "./ResidentForm";
import { supabase } from "../../lib/supabase";

export default function ResidentList() {
  const { data: residents, isLoading } = useResidents();
  const { mutate: deactivate } = useDeactivateResident();
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleEdit = (r) => {
    setEditTarget(r);
    setShowForm(true);
  };

  const handleDeactivate = (id) => {
    if (confirm("Deactivate this resident? They will no longer receive new invoices.")) {
      deactivate(id);
    }
  };

  const handleGenerateLogins = async () => {
    setIsGenerating(true);
    try {
      if (!residents || residents.length === 0) return;
      let count = 0;
      for (const r of residents) {
        if (r.status !== 'active' || r.user_id) continue;
        
        const email = r.email || `unit_${r.unit_number.replace('-', '').toLowerCase()}@demo.com`;
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email: email,
          password: 'DemoResident123!',
          options: { data: { full_name: r.owner_name } }
        });

        if (authError) {
          console.error("Auth error for", email, authError.message);
          continue;
        }
        
        if (authData.user) {
          await supabase.from('profiles').update({ role: 'resident', hoa_id: r.hoa_id }).eq('id', authData.user.id);
          await supabase.from('residents').update({ user_id: authData.user.id, email: email }).eq('id', r.id);
          count++;
        }
      }
      alert(`Successfully generated and linked ${count} resident accounts!`);
      window.location.reload();
    } catch (err) {
      alert("Error: " + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <AppShell title="Residents">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {residents ? `${residents.filter((r) => r.status === "active").length} active residents` : ""}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleGenerateLogins} disabled={isGenerating} className="border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100">
              <Key className="h-4 w-4 mr-1.5" />
              {isGenerating ? "Generating..." : "Generate Demo Logins"}
            </Button>
            <Button size="sm" onClick={() => { setEditTarget(null); setShowForm(true); }}>
              <Plus className="h-4 w-4" />
              Add Resident
            </Button>
          </div>
        </div>

        <Card className="shadow-sm border-primary-100/60 overflow-hidden">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-5 space-y-3">
                {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-lg" />)}
              </div>
            ) : (
              <Table>
                <TableHeader className="bg-primary-50/50">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-6 font-semibold text-primary-800">Resident</TableHead>
                    <TableHead className="font-semibold text-primary-800">Contact</TableHead>
                    <TableHead className="font-semibold text-primary-800">Monthly Dues</TableHead>
                    <TableHead className="font-semibold text-primary-800">Status</TableHead>
                    <TableHead className="text-right pr-6 font-semibold text-primary-800">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-primary-100/50">
                  {(residents ?? []).length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5}>
                        <EmptyState title="No residents yet" description='Click "Add Resident" to get started.' />
                      </TableCell>
                    </TableRow>
                  ) : (
                    (residents ?? []).map((r) => (
                      <TableRow key={r.id} className="hover:bg-primary-50/30 transition-colors group">
                        <TableCell className="pl-6 py-4">
                          <div className="flex items-center gap-3.5">
                            <div className="h-9 w-9 rounded-full bg-gradient-blue flex items-center justify-center text-xs font-bold text-white shadow-sm ring-2 ring-white shrink-0">
                              {r.owner_name.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-foreground group-hover:text-primary-700 transition-colors truncate">
                                {r.owner_name}
                              </p>
                              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium mt-0.5">
                                Unit {r.unit_number}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="py-4">
                          <div className="space-y-0.5">
                            <p className="text-sm text-foreground">{r.email ?? <span className="text-xs italic text-muted-foreground">No email</span>}</p>
                            <p className="text-xs text-muted-foreground">{r.phone ?? "—"}</p>
                          </div>
                        </TableCell>
                        <TableCell className="py-4 font-semibold text-foreground">
                          {formatPHP(r.monthly_dues)}
                        </TableCell>
                        <TableCell className="py-4">
                          <Badge status={r.status} />
                        </TableCell>
                        <TableCell className="pr-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5 transition-opacity">
                            <Button variant="blue-soft" size="sm" className="h-7 text-xs font-semibold" onClick={() => handleEdit(r)}>
                              Edit
                            </Button>
                            {r.status === "active" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 p-0 text-destructive hover:bg-red-50 hover:text-destructive"
                                onClick={() => handleDeactivate(r.id)}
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
        open={showForm}
        onClose={() => { setShowForm(false); setEditTarget(null); }}
        resident={editTarget}
      />
    </AppShell>
  );
}
