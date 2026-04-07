import { PAYMENT_METHOD_LABELS, formatPHP, formatRelativeTime } from "../../lib/formatters";
import { Skeleton } from "../../components/ui/Table";

const METHOD_BADGE = {
  cash:          "bg-slate-100 text-slate-700",
  gcash:         "bg-blue-100 text-blue-700",
  bank_transfer: "bg-purple-100 text-purple-700",
  paymongo:      "bg-emerald-100 text-emerald-700",
  xendit:        "bg-indigo-100 text-indigo-700",
  other:         "bg-slate-100 text-slate-700",
};

export function RecentTransactions({ data, loading }) {
  return (
    <div className="bg-white rounded-[2rem] shadow-[0_12px_40px_rgba(37,99,235,0.03)] border border-slate-50 overflow-hidden">
      <div className="px-8 pt-8 pb-4 flex items-center justify-between">
        <h3 className="text-xl font-bold text-slate-900 tracking-tight">Recent Payments</h3>
        <button className="text-blue-600 font-bold text-sm hover:underline">View All Ledger</button>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/50">
              <th className="px-8 py-4 text-[10px] uppercase tracking-[0.2em] font-bold text-slate-400">Resident</th>
              <th className="px-4 py-4 text-[10px] uppercase tracking-[0.2em] font-bold text-slate-400">Unit Number</th>
              <th className="px-4 py-4 text-[10px] uppercase tracking-[0.2em] font-bold text-slate-400">Amount · Method</th>
              <th className="px-8 py-4 text-[10px] uppercase tracking-[0.2em] font-bold text-slate-400 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="">
            {loading ? (
              [...Array(4)].map((_, i) => (
                <tr key={i}>
                  <td className="px-8 py-5"><div className="flex gap-4"><Skeleton className="h-10 w-10 rounded-full" /><div><Skeleton className="h-4 w-24 mb-1"/><Skeleton className="h-3 w-16" /></div></div></td>
                  <td className="px-4 py-5"><Skeleton className="h-4 w-12" /></td>
                  <td className="px-4 py-5"><Skeleton className="h-4 w-20 mb-1" /><Skeleton className="h-3 w-12" /></td>
                  <td className="px-8 py-5 text-right"><Skeleton className="h-6 w-16 ml-auto rounded-full" /></td>
                </tr>
              ))
            ) : (data ?? []).length === 0 ? (
              <tr>
                <td colSpan={4} className="px-8 py-12 text-center text-slate-500 font-medium">No payments recorded yet</td>
              </tr>
            ) : (
              (data ?? []).map((payment) => (
                <tr key={payment.id} className="group hover:bg-slate-50/80 transition-colors border-t border-slate-50">
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-full bg-blue-50 flex items-center justify-center font-bold text-xs text-blue-600 shrink-0">
                        {payment.residents?.owner_name?.[0]?.toUpperCase() ?? "?"}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">{payment.residents?.owner_name}</p>
                        <p className="text-xs text-slate-500">{payment.invoices?.period_label}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-5 text-sm font-medium text-slate-600">
                    Unit {payment.residents?.unit_number}
                  </td>
                  <td className="px-4 py-5">
                    <p className="text-sm font-bold text-slate-900">{formatPHP(payment.amount_paid)}</p>
                    <span className={`inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${METHOD_BADGE[payment.payment_method] ?? METHOD_BADGE.other}`}>
                      {PAYMENT_METHOD_LABELS[payment.payment_method] ?? "Other"}
                    </span>
                  </td>
                  <td className="px-8 py-5 text-right">
                    <span className="inline-flex items-center px-4 py-1.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-100 uppercase tracking-widest">
                      {formatRelativeTime(payment.paid_at)}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      
      {(!loading && (data ?? []).length > 0) && (
        <div className="p-6 text-center bg-slate-50/30 border-t border-slate-50">
          <button className="text-xs font-bold text-slate-400 uppercase tracking-widest hover:text-blue-600 transition-colors">Load More Transactions</button>
        </div>
      )}
    </div>
  );
}
