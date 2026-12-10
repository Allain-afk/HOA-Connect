import { Check, ShieldCheck, TriangleAlert } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/States";
import { formatRelativeTime } from "../../lib/formatters";
import { cn } from "../../lib/utils";
import { formatLogTime, purposeLabel } from "./visitorLog";

const FLAGGED_REASON = {
  expired: "Pass expired",
  revoked: "Pass revoked",
  exhausted: "Pass used up",
};

// The one thing a guard needs at a glance: who just checked in, and is the pass good.
export function LatestCheckIn({ row, isNew, onOpen }) {
  if (!row) {
    return (
      <Card>
        <EmptyState icon={ShieldCheck} title="Waiting for the first check-in" description="Visitors who scan the gate code appear here instantly." />
      </Card>
    );
  }

  const allowed = row.pass_status_at_entry === "valid";
  const Icon = allowed ? Check : TriangleAlert;

  return (
    <section
      aria-label="Latest check-in"
      className={cn("overflow-hidden rounded-xl border-2 bg-white", allowed ? "border-teal-700" : "border-red-700", isNew && "ring-4 ring-primary-600/40")}
    >
      <div className={cn("flex items-center gap-3 px-5 py-4 text-white", allowed ? "bg-teal-700" : "bg-red-700")}>
        <Icon className="h-8 w-8 shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-display text-2xl font-bold leading-tight">{allowed ? "Pass valid" : "Do not admit"}</p>
          <p className="text-sm">{allowed ? "Verify identity before admitting" : (FLAGGED_REASON[row.pass_status_at_entry] ?? "Pass not valid")}</p>
        </div>
      </div>
      <div className="px-5 py-4">
        <p className="break-words font-display text-2xl font-bold text-slate-900">{row.visitor_name}</p>
        <dl className="mt-3 grid grid-cols-2 gap-3">
          {[
            ["Unit", row.unit_number],
            ["Purpose", purposeLabel(row.purpose)],
            ["Plate", row.vehicle_plate || "—"],
            ["Checked in", `${formatLogTime(row.entered_at)} · ${formatRelativeTime(row.entered_at)}`],
          ].map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs font-medium text-slate-500">{label}</dt>
              <dd className="break-words text-lg font-semibold text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
        <Button variant="secondary" size="lg" block className="mt-4" onClick={() => onOpen(row)}>
          View details
        </Button>
      </div>
    </section>
  );
}
