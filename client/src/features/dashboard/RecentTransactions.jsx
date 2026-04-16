import { Link } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Skeleton } from "../../components/ui/Table";
import { PAYMENT_METHOD_LABELS, formatPHP, formatRelativeTime } from "../../lib/formatters";

const METHOD_BADGE = {
  cash: "bg-slate-100 text-slate-700",
  gcash: "bg-blue-100 text-blue-700",
  bank_transfer: "bg-purple-100 text-purple-700",
  paymongo: "bg-emerald-100 text-emerald-700",
  xendit: "bg-indigo-100 text-indigo-700",
  other: "bg-slate-100 text-slate-700",
};

export function RecentTransactions({ data, loading }) {
  return (
    <div className="overflow-hidden rounded-[2rem] border border-slate-50 bg-white shadow-[0_12px_40px_rgba(37,99,235,0.03)]">
      <div className="flex items-center justify-between px-8 pb-4 pt-8">
        <div>
          <h3 className="text-xl font-bold tracking-tight text-slate-900">Recent Payments</h3>
          <p className="mt-1 text-sm text-slate-500">The latest posted collections across the association.</p>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link to="/admin/payments">Open Payments Page</Link>
        </Button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-slate-50/50">
              <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Resident</th>
              <th className="px-4 py-4 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Unit Number</th>
              <th className="px-4 py-4 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Amount / Method</th>
              <th className="px-8 py-4 text-right text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">When</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [...Array(4)].map((_, index) => (
                <tr key={index}>
                  <td className="px-8 py-5">
                    <div className="flex gap-4">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div>
                        <Skeleton className="mb-1 h-4 w-24" />
                        <Skeleton className="h-3 w-16" />
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-5">
                    <Skeleton className="h-4 w-12" />
                  </td>
                  <td className="px-4 py-5">
                    <Skeleton className="mb-1 h-4 w-20" />
                    <Skeleton className="h-3 w-12" />
                  </td>
                  <td className="px-8 py-5 text-right">
                    <Skeleton className="ml-auto h-6 w-16 rounded-full" />
                  </td>
                </tr>
              ))
            ) : (data ?? []).length === 0 ? (
              <tr>
                <td colSpan={4} className="px-8 py-12 text-center font-medium text-slate-500">
                  No payments recorded yet
                </td>
              </tr>
            ) : (
              (data ?? []).map((payment) => (
                <tr
                  key={payment.id}
                  className="group border-t border-slate-50 transition-colors hover:bg-slate-50/80"
                >
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-600">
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
                    <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${METHOD_BADGE[payment.payment_method] ?? METHOD_BADGE.other}`}>
                      {PAYMENT_METHOD_LABELS[payment.payment_method] ?? "Other"}
                    </span>
                  </td>
                  <td className="px-8 py-5 text-right">
                    <span className="inline-flex items-center rounded-full border border-emerald-100 bg-emerald-50 px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest text-emerald-600">
                      {formatRelativeTime(payment.paid_at)}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {!loading && (data ?? []).length > 0 && (
        <div className="border-t border-slate-50 bg-slate-50/30 p-6 text-center">
          <Button variant="ghost" size="sm" asChild>
            <Link to="/admin/payments">View the full payment ledger</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
