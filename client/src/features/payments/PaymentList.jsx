import { useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { AppShell } from "../../components/layout/AppShell";
import { Button } from "../../components/ui/Button";
import { Card, CardContent } from "../../components/ui/Card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, EmptyState, Skeleton } from "../../components/ui/Table";
import { Badge } from "../../components/ui/Badge";
import { usePayments } from "./usePayments";
import { formatPHP, formatDate, PAYMENT_METHOD_LABELS } from "../../lib/formatters";
import { RecordPaymentModal } from "./RecordPaymentModal";

export default function PaymentList() {
  const { data: payments, isLoading, refetch } = usePayments();
  const [showRecord, setShowRecord] = useState(false);

  return (
    <AppShell title="Payments">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setShowRecord(true)}>
            <Plus className="h-4 w-4" />
            Record Payment
          </Button>
        </div>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-5 space-y-3">
                {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Unit</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead>Amount Paid</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Recorded By</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(payments ?? []).length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8}>
                        <EmptyState
                          title="No payments recorded"
                          description='Use "Record Payment" to log received dues.'
                        />
                      </TableCell>
                    </TableRow>
                  ) : (
                    (payments ?? []).map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-mono font-medium">{p.residents?.unit_number}</TableCell>
                        <TableCell>{p.residents?.owner_name}</TableCell>
                        <TableCell className="text-muted-foreground">{p.invoices?.period_label}</TableCell>
                        <TableCell className="font-semibold text-emerald-600">{formatPHP(p.amount_paid)}</TableCell>
                        <TableCell>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                            {PAYMENT_METHOD_LABELS[p.payment_method] ?? p.payment_method}
                          </span>
                        </TableCell>
                        <TableCell className="text-xs font-mono text-muted-foreground">{p.reference_no ?? "—"}</TableCell>
                        <TableCell className="text-muted-foreground">{formatDate(p.paid_at)}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{p.recorded_by}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <RecordPaymentModal open={showRecord} onClose={() => setShowRecord(false)} />
    </AppShell>
  );
}
