import { StatusBadge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { formatLogDateTime, purposeLabel, recordedViaLabel } from "./visitorLog";

export function LogDetailDialog({ row, onClose }) {
  const details = row
    ? [
        ["Unit", row.unit_number],
        ["Purpose", purposeLabel(row.purpose)],
        ["Vehicle plate", row.vehicle_plate],
        [
          "Phone",
          row.phone && (
            <a href={`tel:${row.phone.replace(/[^\d+]/g, "")}`} className="font-medium text-primary-700 underline">
              {row.phone}
            </a>
          ),
        ],
        ["Pass", row.visitor_passes?.label],
        ["Recorded via", recordedViaLabel(row.recorded_via)],
        ["Checked in", formatLogDateTime(row.entered_at)],
        ["Reference", row.id.slice(0, 8).toUpperCase()],
      ]
    : [];

  return (
    <Modal open={!!row} onClose={onClose} title={row?.visitor_name ?? ""} size="sm">
      {row && (
        <div className="space-y-4">
          <StatusBadge status={row.pass_status_at_entry} className="text-sm" />
          <dl className="divide-y divide-slate-100">
            {details.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-2.5 text-base">
                <dt className="text-slate-600">{label}</dt>
                <dd className="min-w-0 break-words text-right font-medium text-slate-900">{value || "—"}</dd>
              </div>
            ))}
          </dl>
          <Button size="xl" block onClick={onClose}>
            Close
          </Button>
        </div>
      )}
    </Modal>
  );
}
