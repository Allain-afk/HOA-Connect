import { AppShell } from "../../components/layout/AppShell";
import { KpiCards } from "./KpiCards";
import { RevenueChart } from "./RevenueChart";
import { CollectionRateChart } from "./CollectionRateChart";
import { DelinquencyTable } from "./DelinquencyTable";
import { RecentTransactions } from "./RecentTransactions";
import { useDashboard } from "./useDashboard";

export default function FinancialDashboard() {
  const { summary, revenue, delinquents, recent } = useDashboard();

  return (
    <AppShell title="Financial Dashboard">
      <div className="space-y-5">
        {/* KPI Cards */}
        <KpiCards data={summary.data} loading={summary.isLoading} />

        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <RevenueChart data={revenue.data} loading={revenue.isLoading} />
          </div>
          <CollectionRateChart data={summary.data} loading={summary.isLoading} />
        </div>

        {/* Tables row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <DelinquencyTable data={delinquents.data} loading={delinquents.isLoading} />
          <RecentTransactions data={recent.data} loading={recent.isLoading} />
        </div>
      </div>
    </AppShell>
  );
}
