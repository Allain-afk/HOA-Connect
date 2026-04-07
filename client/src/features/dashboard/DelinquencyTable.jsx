import { Bell, Loader2 } from "lucide-react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, EmptyState, Skeleton } from "../../components/ui/Table";
import { Badge } from "../../components/ui/Badge";
import { formatPHP, daysPastDue } from "../../lib/formatters";
import { useSendNotification } from "../invoicing/useInvoices";
import { useState } from "react";

export function DelinquencyTable({ data, loading }) {
  const { mutate: sendNotif, isPending } = useSendNotification();
  const [notifying, setNotifying] = useState(null);

  const handleRemind = async (invoice) => {
    setNotifying(invoice.id);
    sendNotif(
      { invoiceId: invoice.id, residentId: invoice.residents.id, type: "reminder" },
      { onSettled: () => setNotifying(null) }
    );
  };

  return (
    <div className="bg-white rounded-[2rem] shadow-[0_12px_40px_rgba(37,99,235,0.03)] border border-slate-50 overflow-hidden">
      <div className="px-8 pt-8 pb-4 flex items-center justify-between">
        <h3 className="text-xl font-bold text-slate-900 tracking-tight">Delinquent Accounts</h3>
        <button className="text-blue-600 font-bold text-sm hover:underline">View All Overdue</button>
      </div>
      <div className="overflow-x-auto px-4 pb-4">
        {loading ? (
          <div className="p-5 space-y-3">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
          </div>
        ) : (
          <Table className="border-none">
            <TableHeader className="bg-transparent">
              <TableRow className="border-none hover:bg-transparent">
                <TableHead className="text-[10px] uppercase tracking-[0.2em] font-bold text-slate-400">Unit</TableHead>
                <TableHead className="text-[10px] uppercase tracking-[0.2em] font-bold text-slate-400">Owner</TableHead>
                <TableHead className="text-[10px] uppercase tracking-[0.2em] font-bold text-slate-400">Period</TableHead>
                <TableHead className="text-[10px] uppercase tracking-[0.2em] font-bold text-slate-400">Amount</TableHead>
                <TableHead className="text-[10px] uppercase tracking-[0.2em] font-bold text-slate-400">Overdue</TableHead>
                <TableHead className="text-[10px] uppercase tracking-[0.2em] font-bold text-slate-400">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data ?? []).length === 0 ? (
                <TableRow className="border-none hover:bg-transparent">
                  <TableCell colSpan={6} className="h-32 text-center">
                    <EmptyState title="No delinquent accounts" description="All residents are on track!" />
                  </TableCell>
                </TableRow>
              ) : (
                (data ?? []).map((invoice) => (
                  <TableRow key={invoice.id} className="border-none hover:bg-red-50/50 transition-colors rounded-xl overflow-hidden group">
                    <TableCell className="font-mono font-medium text-slate-600 rounded-l-xl pl-4">{invoice.residents?.unit_number}</TableCell>
                    <TableCell className="font-bold text-slate-900">{invoice.residents?.owner_name}</TableCell>
                    <TableCell className="text-slate-500 font-medium text-sm">{invoice.period_label}</TableCell>
                    <TableCell className="font-extrabold text-slate-900">{formatPHP(invoice.total_due)}</TableCell>
                    <TableCell>
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-[10px] font-bold bg-red-50 text-red-600 border border-red-100 uppercase tracking-widest">
                        {daysPastDue(invoice.due_date)} days
                      </span>
                    </TableCell>
                    <TableCell className="rounded-r-xl pr-4">
                      <button
                        onClick={() => handleRemind(invoice)}
                        disabled={notifying === invoice.id || isPending}
                        className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 text-slate-600 hover:bg-blue-50 hover:text-blue-600 rounded-xl font-bold text-xs transition-colors disabled:opacity-50"
                      >
                        {notifying === invoice.id ? (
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
