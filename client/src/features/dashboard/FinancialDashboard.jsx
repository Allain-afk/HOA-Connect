import { useState } from "react";
import { Coins, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import { AppShell } from "../../components/layout/AppShell";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { ErrorState } from "../../components/ui/States";
import { GenerateInvoicesModal } from "../invoicing/GenerateInvoicesModal";
import { RecordPaymentModal } from "../payments/RecordPaymentModal";
import { CollectionRateChart } from "./CollectionRateChart";
import { DelinquencyTable } from "./DelinquencyTable";
import { KpiCards } from "./KpiCards";
import { RecentTransactions } from "./RecentTransactions";
import { RevenueChart } from "./RevenueChart";
import { useDashboard } from "./useDashboard";

export default function FinancialDashboard() {
  const { summary, revenue, delinquents, recent } = useDashboard();
  const [showGenerate, setShowGenerate] = useState(false);
  const [showPayment, setShowPayment] = useState(false);

  const headerActions = (
    <>
      <Button variant="ghost" asChild>
        <Link to="/admin/invoices?status=overdue">Review overdue</Link>
      </Button>
      <Button variant="secondary" onClick={() => setShowPayment(true)}>
        <Coins className="h-4 w-4" aria-hidden="true" />
        Record payment
      </Button>
      <Button onClick={() => setShowGenerate(true)}>
        <Zap className="h-4 w-4" aria-hidden="true" />
        Generate invoices
      </Button>
    </>
  );

  return (
    <AppShell
      title="Financial Dashboard"
      subtitle="Monitor collection health, clear overdue accounts, and jump directly into the billing workflows."
      actions={headerActions}
    >
      <div className="space-y-4 lg:space-y-5">
        {summary.error ? (
          <Card>
            <ErrorState title="Could not load the summary" error={summary.error} onRetry={summary.refetch} />
          </Card>
        ) : (
          <KpiCards data={summary.data} loading={summary.isLoading} />
        )}

        <div className="grid grid-cols-1 gap-4 lg:gap-5 xl:grid-cols-3">
          <div className="min-w-0 xl:col-span-2">
            <RevenueChart data={revenue.data} loading={revenue.isLoading} error={revenue.error} onRetry={revenue.refetch} />
          </div>
          <CollectionRateChart data={summary.data} loading={summary.isLoading} error={summary.error} onRetry={summary.refetch} />
        </div>

        <div className="grid grid-cols-1 items-start gap-4 lg:gap-5 xl:grid-cols-2">
          <DelinquencyTable data={delinquents.data} loading={delinquents.isLoading} error={delinquents.error} onRetry={delinquents.refetch} />
          <RecentTransactions data={recent.data} loading={recent.isLoading} error={recent.error} onRetry={recent.refetch} />
        </div>
      </div>

      <GenerateInvoicesModal open={showGenerate} onClose={() => setShowGenerate(false)} />
      <RecordPaymentModal
        key={showPayment ? "dashboard-record-open" : "dashboard-record-closed"}
        open={showPayment}
        onClose={() => setShowPayment(false)}
      />
    </AppShell>
  );
}
