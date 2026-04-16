import { useState } from "react";
import { Loader2, Zap } from "lucide-react";
import { Modal } from "../../components/ui/Modal";
import { Button } from "../../components/ui/Button";
import { FormField, Select } from "../../components/ui/Form";
import { useGenerateInvoices } from "./useInvoices";
import { useActiveResidents } from "../residents/useResidents";

const ALL_ACTIVE_RESIDENTS = "__all__";

export function GenerateInvoicesModal({ open, onClose }) {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [residentId, setResidentId] = useState(ALL_ACTIVE_RESIDENTS);
  const [result, setResult] = useState(null);
  const { data: residents } = useActiveResidents();
  const { mutate: generate, isPending } = useGenerateInvoices();

  const months = Array.from({ length: 12 }, (_, index) => ({
    v: index + 1,
    l: new Date(2000, index).toLocaleString("en-PH", { month: "long" }),
  }));
  const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

  const handleGenerate = () => {
    setResult(null);
    generate(
      {
        month: Number(month),
        year: Number(year),
        residentId: residentId === ALL_ACTIVE_RESIDENTS ? null : residentId,
      },
      {
        onSuccess: (response) => setResult(response),
        onError: (error) => setResult({ error: error.message }),
      }
    );
  };

  const handleClose = () => {
    setResult(null);
    setResidentId(ALL_ACTIVE_RESIDENTS);
    onClose();
  };

  return (
    <Modal open={open} onClose={handleClose} title="Generate Monthly Invoices" size="sm">
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Create a billing run for one resident or all active residents. Duplicate invoices for the same month are skipped automatically for the selected scope.
        </p>

        <FormField label="Send to">
          <Select value={residentId} onChange={(event) => setResidentId(event.target.value)}>
            <option value={ALL_ACTIVE_RESIDENTS}>All active residents</option>
            {(residents ?? []).map((resident) => (
              <option key={resident.id} value={resident.id}>
                Unit {resident.unit_number} - {resident.owner_name}
              </option>
            ))}
          </Select>
        </FormField>

        <div className="grid grid-cols-2 gap-3">
          <FormField label="Month">
            <Select value={month} onChange={(event) => setMonth(event.target.value)}>
              {months.map((item) => (
                <option key={item.v} value={item.v}>
                  {item.l}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Year">
            <Select value={year} onChange={(event) => setYear(event.target.value)}>
              {years.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
          <strong>Penalty rule:</strong> A fixed PHP 5.00 penalty is applied to overdue
          invoices from previous periods.
        </div>

        {result && !result.error && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">
            Generated <strong>{result.created}</strong> invoices for <strong>{result.scopeLabel}</strong>.
            {result.skipped > 0 && (
              <span> {result.skipped} already existed and were skipped.</span>
            )}
          </div>
        )}

        {result?.error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
            {result.error}
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <Button variant="outline" onClick={handleClose} className="flex-1">
            Cancel
          </Button>
          <Button onClick={handleGenerate} disabled={isPending} className="flex-1">
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
            {isPending ? "Generating..." : "Generate"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
