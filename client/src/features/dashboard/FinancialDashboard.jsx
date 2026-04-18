import { useState } from "react";
import { Coins, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { AppShell } from "../../components/layout/AppShell";
import { Button } from "../../components/ui/Button";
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
  const [showRecord, setShowRecord] = useState(false);

  const headerActions = (
    <>
      <Button variant="outline" size="sm" asChild>
        <Link to="/admin/invoices?status=overdue">Review Overdue</Link>
      </Button>
      <Button variant="blue-soft" size="sm" onClick={() => setShowRecord(true)}>
        <Coins className="h-4 w-4" />
        Record Payment
      </Button>
      <Button size="sm" onClick={() => setShowGenerate(true)}>
        <Plus className="h-4 w-4" />
        Generate Invoices
      </Button>
    </>
  );

  return (
    <AppShell
      title="Financial Dashboard"
      subtitle="Monitor collection health, clear overdue accounts, and jump directly into the billing workflows."
      actions={headerActions}
    >
      <div className="space-y-5">
        <KpiCards data={summary.data} loading={summary.isLoading} />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <RevenueChart data={revenue.data} loading={revenue.isLoading} />
          </div>
          <CollectionRateChart data={summary.data} loading={summary.isLoading} />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <DelinquencyTable data={delinquents.data} loading={delinquents.isLoading} />
          <RecentTransactions data={recent.data} loading={recent.isLoading} />
        </div>
      </div>

      <GenerateInvoicesModal open={showGenerate} onClose={() => setShowGenerate(false)} />
      <RecordPaymentModal
        key={showRecord ? "dashboard-record-open" : "dashboard-record-closed"}
        open={showRecord}
        onClose={() => setShowRecord(false)}
      />
    </AppShell>
  );
}
