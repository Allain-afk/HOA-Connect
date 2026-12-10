import { CreditCard } from "lucide-react";
import { Link } from "react-router-dom";
import { Avatar } from "../../components/ui/Avatar";
import { Button } from "../../components/ui/Button";
import { Card, CardHeader } from "../../components/ui/Card";
import { EmptyState, ErrorState, ListSkeleton } from "../../components/ui/States";
import { PAYMENT_METHOD_LABELS, formatPHP, formatRelativeTime } from "../../lib/formatters";

export function RecentTransactions({ data, loading, error, onRetry }) {
  return (
    <Card className="overflow-hidden">
      <CardHeader
        title="Recent payments"
        description="Latest posted collections."
        action={
          <Button variant="ghost" size="sm" asChild>
            <Link to="/admin/payments">View payment ledger</Link>
          </Button>
        }
      />
      {loading ? (
        <ListSkeleton rows={4} label="Loading recent payments" />
      ) : error ? (
        <ErrorState title="Could not load recent payments" error={error} onRetry={onRetry} />
      ) : (data ?? []).length === 0 ? (
        <EmptyState icon={CreditCard} title="No payments recorded yet" description="Posted payments will be listed here." />
      ) : (
        <ul className="divide-y divide-slate-100">
          {data.map((payment) => (
            <li key={payment.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
              <Avatar name={payment.residents?.owner_name} className="hidden min-[400px]:flex" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900">{payment.residents?.owner_name}</p>
                <p className="truncate text-xs text-slate-500">
                  Unit {payment.residents?.unit_number} · {payment.invoices?.period_label}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-semibold tabular-nums text-slate-900">{formatPHP(payment.amount_paid)}</p>
                <p className="text-xs text-slate-500">
                  {PAYMENT_METHOD_LABELS[payment.payment_method] ?? "Other"} · {formatRelativeTime(payment.paid_at)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
