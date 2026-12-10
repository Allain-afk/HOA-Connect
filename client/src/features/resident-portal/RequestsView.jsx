import { useState } from "react";
import { Plus, Wrench } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { FilterTabs } from "../../components/ui/FilterTabs";
import { EmptyState, ErrorState, ListSkeleton } from "../../components/ui/States";
import { PageHeading } from "./PortalShell";
import { ACTIVE_REQUEST_STATUSES } from "./portalHelpers";
import { RequestItem } from "./RequestItem";

const FILTERS = [
  { value: "active", label: "Active" },
  { value: "closed", label: "Closed" },
  { value: "all", label: "All" },
];

const matches = {
  active: (request) => ACTIVE_REQUEST_STATUSES.includes(request.status),
  closed: (request) => !ACTIVE_REQUEST_STATUSES.includes(request.status),
  all: () => true,
};

export function RequestsView({ requests, onNewRequest }) {
  const [filter, setFilter] = useState("all");
  const rows = requests.data ?? [];
  const visible = rows.filter(matches[filter]);
  const counts = Object.fromEntries(FILTERS.map(({ value }) => [value, rows.filter(matches[value]).length]));

  return (
    <>
      <PageHeading
        title="Maintenance requests"
        description="Report a problem and follow your HOA’s response."
        action={
          <Button size="lg" onClick={onNewRequest}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New request
          </Button>
        }
      />
      <div className="mb-3">
        <FilterTabs touch label="Filter requests" options={FILTERS} value={filter} onChange={setFilter} counts={counts} />
      </div>
      <Card className="overflow-hidden">
        {requests.error ? (
          <ErrorState title="Could not load your requests" error={requests.error} onRetry={requests.refetch} />
        ) : requests.isLoading ? (
          <ListSkeleton label="Loading requests" />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title={rows.length ? "No requests in this view" : "No requests yet"}
            description={rows.length ? undefined : "Choose New request to tell your HOA what needs attention."}
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {visible.map((request) => (
              <RequestItem key={request.id} request={request} detailed />
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
