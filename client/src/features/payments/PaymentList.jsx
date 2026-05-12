import { useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { AppShell } from "../../components/layout/AppShell";
import { Card, CardContent } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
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
import { PAYMENT_METHOD_LABELS, formatDate, formatPHP } from "../../lib/formatters";
import { RecordPaymentModal } from "./RecordPaymentModal";
import { usePayments } from "./usePayments";

export default function PaymentList() {
  const { data: paymentsResponse, isLoading, refetch } = usePayments();
  const payments = paymentsResponse?.data;
  const [showRecord, setShowRecord] = useState(false);

  const headerActions = (
    <>
      <Button variant="outline" size="sm" onClick={() => refetch()}>
        <RefreshCw className="h-4 w-4" />
        Refresh
      </Button>
      <Button size="sm" onClick={() => setShowRecord(true)}>
        <Plus className="h-4 w-4" />
        Record Payment
      </Button>
    </>
  );

  return (
    <AppShell
      title="Payments"
      subtitle="Review posted collections, audit references, and add new payment entries without leaving the ledger."
      actions={headerActions}
    >
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          {payments ? `${payments.length} payment records loaded` : ""}
        </p>

        <Card className="overflow-hidden border-slate-200/80 shadow-sm">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="space-y-3 p-5">
                {[...Array(6)].map((_, index) => (
                  <Skeleton key={index} className="h-10 w-full" />
                ))}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Unit</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead className="hidden md:table-cell">Period</TableHead>
                    <TableHead>Amount Paid</TableHead>
                    <TableHead className="hidden sm:table-cell">Method</TableHead>
                    <TableHead className="hidden lg:table-cell">Reference</TableHead>
                    <TableHead className="hidden md:table-cell">Date</TableHead>
                    <TableHead className="hidden xl:table-cell">Recorded By</TableHead>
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
                    (payments ?? []).map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell className="font-mono font-medium">{payment.residents?.unit_number}</TableCell>
                        <TableCell>{payment.residents?.owner_name}</TableCell>
                        <TableCell className="hidden text-muted-foreground md:table-cell">{payment.invoices?.period_label}</TableCell>
                        <TableCell className="font-semibold text-emerald-600">{formatPHP(payment.amount_paid)}</TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                            {PAYMENT_METHOD_LABELS[payment.payment_method] ?? payment.payment_method}
                          </span>
                        </TableCell>
                        <TableCell className="hidden font-mono text-xs text-muted-foreground lg:table-cell">{payment.reference_no ?? "-"}</TableCell>
                        <TableCell className="hidden text-muted-foreground md:table-cell">{formatDate(payment.paid_at)}</TableCell>
                        <TableCell className="hidden text-xs text-muted-foreground xl:table-cell">{payment.recorded_by}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <RecordPaymentModal
        key={showRecord ? "payments-record-open" : "payments-record-closed"}
        open={showRecord}
        onClose={() => setShowRecord(false)}
      />
    </AppShell>
  );
}
