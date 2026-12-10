import { useState } from "react";
import { Bell, CheckCircle2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Card, CardHeader } from "../../components/ui/Card";
import { EmptyState, ErrorState, ListSkeleton } from "../../components/ui/States";
import { TBody, Td, Th, THead, Tr } from "../../components/ui/Table";
import { invoicePaid, invoiceRemaining } from "../../lib/billing";
import { daysPastDue, formatPHP } from "../../lib/formatters";
import { useSendNotification } from "../invoicing/useInvoices";

export function DelinquencyTable({ data, loading, error, onRetry }) {
  const { mutate: sendNotification, isPending } = useSendNotification();
  const [notifyingId, setNotifyingId] = useState(null);

  const handleRemind = (invoice) => {
    setNotifyingId(invoice.id);
    sendNotification(
      { invoiceId: invoice.id, residentId: invoice.residents.id },
      { onSettled: () => setNotifyingId(null) }
    );
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader
        title="Delinquent accounts"
        description="Oldest balances first."
        action={
          <Button variant="ghost" size="sm" asChild>
            <Link to="/admin/invoices?status=overdue">Open overdue queue</Link>
          </Button>
        }
      />
      {loading ? (
        <ListSkeleton rows={4} label="Loading delinquent accounts" />
      ) : error ? (
        <ErrorState title="Could not load delinquent accounts" error={error} onRetry={onRetry} />
      ) : (data ?? []).length === 0 ? (
        <EmptyState icon={CheckCircle2} title="No delinquent accounts" description="All residents are on track." />
      ) : (
        <div className="max-h-[26rem] overflow-auto" tabIndex={0} role="region" aria-label="Delinquent accounts list">
          <table className="w-full text-left text-sm">
            <THead className="sticky top-0">
              <tr>
                <Th>Resident</Th>
                <Th className="text-right">Balance</Th>
                <Th className="hidden sm:table-cell xl:hidden 2xl:table-cell">Overdue</Th>
                <Th><span className="sr-only">Action</span></Th>
              </tr>
            </THead>
            <TBody>
              {data.map((invoice) => (
                <Tr key={invoice.id}>
                  <Td>
                    <p className="font-medium text-slate-900">{invoice.residents?.owner_name}</p>
                    <p className="text-xs text-slate-500">
                      Unit {invoice.residents?.unit_number} · {invoice.period_label}
                    </p>
                    <p className="text-xs text-red-700 sm:hidden xl:block 2xl:hidden">{daysPastDue(invoice.due_date)} days overdue</p>
                  </Td>
                  <Td className="whitespace-nowrap text-right tabular-nums">
                    <p className="font-medium text-slate-900">{formatPHP(invoiceRemaining(invoice))}</p>
                    {invoicePaid(invoice) > 0 && <p className="text-xs text-slate-500">of {formatPHP(invoice.total_due)}</p>}
                  </Td>
                  <Td className="hidden whitespace-nowrap font-medium tabular-nums text-red-700 sm:table-cell xl:hidden 2xl:table-cell">{daysPastDue(invoice.due_date)} days</Td>
                  <Td className="text-right">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleRemind(invoice)}
                      disabled={notifyingId === invoice.id || isPending}
                      isLoading={notifyingId === invoice.id}
                      aria-label={`Send reminder to ${invoice.residents?.owner_name} for ${invoice.period_label}`}
                    >
                      {notifyingId !== invoice.id && <Bell className="h-3.5 w-3.5" aria-hidden="true" />}
                      <span className="hidden sm:inline">Remind</span>
                    </Button>
                  </Td>
                </Tr>
              ))}
            </TBody>
          </table>
        </div>
      )}
    </Card>
  );
}
