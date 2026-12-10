import { useState } from "react";
import { CreditCard, Plus, RefreshCw } from "lucide-react";
import { AppShell } from "../../components/layout/AppShell";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Pagination } from "../../components/ui/Pagination";
import { EmptyState, ErrorState, ListSkeleton } from "../../components/ui/States";
import { usePageClamp } from "../../components/ui/usePageClamp";
import { Table, TBody, Td, Th, THead, Tr } from "../../components/ui/Table";
import { PAYMENT_METHOD_LABELS, formatDate, formatPHP } from "../../lib/formatters";
import { RecordPaymentModal } from "./RecordPaymentModal";
import { usePayments } from "./usePayments";

const PAGE_SIZE = 20;

export default function PaymentList() {
  const [page, setPage] = useState(1);
  const { data: paymentsResponse, isLoading, isFetching, error, refetch } = usePayments({ page, pageSize: PAGE_SIZE });
  usePageClamp(error, page, setPage);
  const payments = paymentsResponse?.data;
  const rows = payments ?? [];
  const total = paymentsResponse?.count ?? rows.length;
  const [showRecord, setShowRecord] = useState(false);

  const method = (payment) => PAYMENT_METHOD_LABELS[payment.payment_method] ?? payment.payment_method;

  const headerActions = (
    <>
      <Button variant="secondary" onClick={() => refetch()} disabled={isFetching}>
        <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} aria-hidden="true" />
        Refresh
      </Button>
      <Button onClick={() => setShowRecord(true)}>
        <Plus className="h-4 w-4" aria-hidden="true" />
        Record payment
      </Button>
    </>
  );

  return (
    <AppShell
      title="Payments"
      subtitle="Review posted collections, audit references, and add new payment entries without leaving the ledger."
      actions={headerActions}
    >
      <Card className="overflow-hidden">
        <div className="border-b border-slate-200 px-4 py-3 sm:px-5">
          <h2 className="text-sm font-semibold text-slate-900">Ledger</h2>
        </div>

        {isLoading ? (
          <ListSkeleton rows={6} label="Loading payments" />
        ) : error ? (
          <ErrorState title="Could not load payments" error={error} onRetry={refetch} />
        ) : rows.length === 0 ? (
          <EmptyState icon={CreditCard} title="No payments recorded" description='Use "Record payment" to log received dues.' />
        ) : (
          <Table>
            <THead>
              <tr>
                <Th>Resident</Th>
                <Th className="hidden md:table-cell">Period</Th>
                <Th className="hidden sm:table-cell">Method</Th>
                <Th className="hidden lg:table-cell">Reference</Th>
                <Th className="hidden md:table-cell">Date</Th>
                <Th className="hidden 2xl:table-cell">Recorded by</Th>
                <Th className="text-right">Amount paid</Th>
              </tr>
            </THead>
            <TBody>
              {rows.map((payment) => (
                <Tr key={payment.id}>
                  <Td>
                    <p className="font-medium text-slate-900">{payment.residents?.owner_name}</p>
                    <p className="text-xs text-slate-500">
                      Unit {payment.residents?.unit_number}
                      <span className="md:hidden"> · {formatDate(payment.paid_at)}</span>
                      <span className="sm:hidden"> · {method(payment)}</span>
                    </p>
                  </Td>
                  <Td className="hidden whitespace-nowrap text-slate-600 md:table-cell">{payment.invoices?.period_label}</Td>
                  <Td className="hidden sm:table-cell">
                    <Badge>{method(payment)}</Badge>
                  </Td>
                  <Td className="hidden font-mono text-xs text-slate-600 lg:table-cell">{payment.reference_no ?? "—"}</Td>
                  <Td className="hidden whitespace-nowrap text-slate-600 md:table-cell">{formatDate(payment.paid_at)}</Td>
                  <Td className="hidden text-slate-600 2xl:table-cell">{payment.recorded_by}</Td>
                  <Td className="whitespace-nowrap text-right font-medium tabular-nums text-slate-900">
                    {formatPHP(payment.amount_paid)}
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
        {payments && <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} noun="payments" />}
      </Card>

      <RecordPaymentModal
        key={showRecord ? "payments-record-open" : "payments-record-closed"}
        open={showRecord}
        onClose={() => setShowRecord(false)}
      />
    </AppShell>
  );
}
