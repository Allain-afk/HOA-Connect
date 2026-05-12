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
    <div className="overflow-hidden rounded-3xl border border-slate-50 bg-white shadow-[0_12px_40px_rgba(37,99,235,0.03)] sm:rounded-[2rem]">
      <div className="flex flex-col items-start gap-2 px-5 pb-4 pt-6 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:pt-8">
        <div className="min-w-0">
          <h3 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">Recent Payments</h3>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">The latest posted collections across the association.</p>
        </div>
        <Button variant="ghost" size="sm" className="-ml-2 self-start sm:ml-0 sm:self-auto" asChild>
          <Link to="/admin/payments">Open Payments Page</Link>
        </Button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-slate-50/50">
              <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 sm:px-8">Resident</th>
              <th className="hidden px-4 py-4 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 md:table-cell">Unit</th>
              <th className="px-3 py-4 text-right text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 sm:px-4 sm:text-left">Amount</th>
              <th className="hidden px-5 py-4 text-right text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 sm:table-cell sm:px-8">When</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [...Array(4)].map((_, index) => (
                <tr key={index}>
                  <td className="px-5 py-5 sm:px-8">
                    <div className="flex gap-3 sm:gap-4">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div>
                        <Skeleton className="mb-1 h-4 w-24" />
                        <Skeleton className="h-3 w-16" />
                      </div>
                    </div>
                  </td>
                  <td className="hidden px-4 py-5 md:table-cell">
                    <Skeleton className="h-4 w-12" />
                  </td>
                  <td className="px-3 py-5 sm:px-4">
                    <Skeleton className="mb-1 h-4 w-20" />
                    <Skeleton className="h-3 w-12" />
                  </td>
                  <td className="hidden px-5 py-5 text-right sm:table-cell sm:px-8">
                    <Skeleton className="ml-auto h-6 w-16 rounded-full" />
                  </td>
                </tr>
              ))
            ) : (data ?? []).length === 0 ? (
              <tr>
                <td colSpan={4} className="px-5 py-12 text-center font-medium text-slate-500 sm:px-8">
                  No payments recorded yet
                </td>
              </tr>
            ) : (
              (data ?? []).map((payment) => (
                <tr
                  key={payment.id}
                  className="group border-t border-slate-50 transition-colors hover:bg-slate-50/80"
                >
                  <td className="px-5 py-4 sm:px-8 sm:py-5">
                    <div className="flex items-center gap-3 sm:gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-600">
                        {payment.residents?.owner_name?.[0]?.toUpperCase() ?? "?"}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900 sm:text-base">{payment.residents?.owner_name}</p>
                        <p className="truncate text-[11px] text-slate-500 sm:text-xs">
                          <span className="md:hidden">Unit {payment.residents?.unit_number} · </span>
                          {payment.invoices?.period_label}
                        </p>
                        <p className="mt-1 text-[10px] text-slate-400 sm:hidden">
                          {formatRelativeTime(payment.paid_at)}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="hidden px-4 py-5 text-sm font-medium text-slate-600 md:table-cell">
                    Unit {payment.residents?.unit_number}
                  </td>
                  <td className="px-3 py-4 text-right sm:px-4 sm:py-5 sm:text-left">
                    <p className="whitespace-nowrap text-sm font-bold text-slate-900">{formatPHP(payment.amount_paid)}</p>
                    <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${METHOD_BADGE[payment.payment_method] ?? METHOD_BADGE.other}`}>
                      {PAYMENT_METHOD_LABELS[payment.payment_method] ?? "Other"}
                    </span>
                  </td>
                  <td className="hidden px-5 py-5 text-right sm:table-cell sm:px-8">
                    <span className="inline-flex items-center rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-emerald-600">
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
        <div className="border-t border-slate-50 bg-slate-50/30 p-4 text-center sm:p-6">
          <Button variant="ghost" size="sm" asChild>
            <Link to="/admin/payments">View the full payment ledger</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
