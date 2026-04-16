import { useState } from "react";
import { Bell, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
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
import { daysPastDue, formatPHP } from "../../lib/formatters";
import { useSendNotification } from "../invoicing/useInvoices";

export function DelinquencyTable({ data, loading }) {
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
    <div className="overflow-hidden rounded-[2rem] border border-slate-50 bg-white shadow-[0_12px_40px_rgba(37,99,235,0.03)]">
      <div className="flex items-center justify-between px-8 pb-4 pt-8">
        <div>
          <h3 className="text-xl font-bold tracking-tight text-slate-900">Delinquent Accounts</h3>
          <p className="mt-1 text-sm text-slate-500">Prioritize reminders for the oldest balances first.</p>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link to="/admin/invoices?status=overdue">Open Overdue Queue</Link>
        </Button>
      </div>

      <div className="overflow-x-auto px-4 pb-4">
        {loading ? (
          <div className="space-y-3 p-5">
            {[...Array(3)].map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : (
          <Table className="border-none">
            <TableHeader className="bg-transparent">
              <TableRow className="border-none hover:bg-transparent">
                <TableHead className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Unit</TableHead>
                <TableHead className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Owner</TableHead>
                <TableHead className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Period</TableHead>
                <TableHead className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Amount</TableHead>
                <TableHead className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Overdue</TableHead>
                <TableHead className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data ?? []).length === 0 ? (
                <TableRow className="border-none hover:bg-transparent">
                  <TableCell colSpan={6} className="h-32 text-center">
                    <EmptyState title="No delinquent accounts" description="All residents are on track." />
                  </TableCell>
                </TableRow>
              ) : (
                (data ?? []).map((invoice) => (
                  <TableRow
                    key={invoice.id}
                    className="group overflow-hidden rounded-xl border-none transition-colors hover:bg-red-50/50"
                  >
                    <TableCell className="rounded-l-xl pl-4 font-mono font-medium text-slate-600">
                      {invoice.residents?.unit_number}
                    </TableCell>
                    <TableCell className="font-bold text-slate-900">{invoice.residents?.owner_name}</TableCell>
                    <TableCell className="text-sm font-medium text-slate-500">{invoice.period_label}</TableCell>
                    <TableCell className="font-extrabold text-slate-900">{formatPHP(invoice.total_due)}</TableCell>
                    <TableCell>
                      <span className="inline-flex items-center rounded-full border border-red-100 bg-red-50 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-red-600">
                        {daysPastDue(invoice.due_date)} days
                      </span>
                    </TableCell>
                    <TableCell className="rounded-r-xl pr-4">
                      <button
                        onClick={() => handleRemind(invoice)}
                        disabled={notifyingId === invoice.id || isPending}
                        className="flex items-center gap-1.5 rounded-xl bg-slate-50 px-3 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50"
                      >
                        {notifyingId === invoice.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Bell className="h-4 w-4" />
                        )}
                        Remind
                      </button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
