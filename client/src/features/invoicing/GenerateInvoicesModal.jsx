import { useState } from "react";
import { Loader2, Zap } from "lucide-react";
import { Modal } from "../../components/ui/Modal";
import { Button } from "../../components/ui/Button";
import { FormField, Input, Select } from "../../components/ui/Form";
import { useGenerateInvoices } from "./useInvoices";
import { useActiveResidents } from "../residents/useResidents";

const ALL_ACTIVE_RESIDENTS = "__all__";

function toDateInputValue(year, month, day = 1) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function GenerateInvoicesModal({ open, onClose }) {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [residentId, setResidentId] = useState(ALL_ACTIVE_RESIDENTS);
  const [dueDateMode, setDueDateMode] = useState("resident_default");
  const [customDueDate, setCustomDueDate] = useState(() =>
    toDateInputValue(now.getFullYear(), now.getMonth() + 1, 1)
  );
  const [result, setResult] = useState(null);
  const { data: residents } = useActiveResidents();
  const { mutate: generate, isPending } = useGenerateInvoices();

  const selectedResident =
    residentId === ALL_ACTIVE_RESIDENTS ? null : (residents ?? []).find((resident) => resident.id === residentId);
  const previewDueDay = selectedResident?.default_due_day ?? 1;

  const months = Array.from({ length: 12 }, (_, index) => ({
    v: index + 1,
    l: new Date(2000, index).toLocaleString("en-PH", { month: "long" }),
  }));
  const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

  const handleGenerate = () => {
    setResult(null);

    if (dueDateMode === "custom" && !customDueDate) {
      setResult({ error: "Please choose a custom due date." });
      return;
    }

    generate(
      {
        month: Number(month),
        year: Number(year),
        residentId: residentId === ALL_ACTIVE_RESIDENTS ? null : residentId,
        dueDateMode,
        customDueDate: dueDateMode === "custom" ? customDueDate : null,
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
    setDueDateMode("resident_default");
    setCustomDueDate(toDateInputValue(Number(year), Number(month), 1));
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
            <Select
              value={month}
              onChange={(event) => {
                const nextMonth = Number(event.target.value);
                setMonth(nextMonth);
                if (dueDateMode === "custom") {
                  setCustomDueDate(toDateInputValue(Number(year), nextMonth, 1));
                }
              }}
            >
              {months.map((item) => (
                <option key={item.v} value={item.v}>
                  {item.l}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Year">
            <Select
              value={year}
              onChange={(event) => {
                const nextYear = Number(event.target.value);
                setYear(nextYear);
                if (dueDateMode === "custom") {
                  setCustomDueDate(toDateInputValue(nextYear, Number(month), 1));
                }
              }}
            >
              {years.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <FormField label="Due Date Rule">
          <Select value={dueDateMode} onChange={(event) => setDueDateMode(event.target.value)}>
            <option value="resident_default">Use resident default due day</option>
            <option value="custom">Set one custom due date for this run</option>
          </Select>
        </FormField>

        {dueDateMode === "custom" ? (
          <FormField label="Custom Due Date">
            <Input
              type="date"
              value={customDueDate}
              onChange={(event) => setCustomDueDate(event.target.value)}
              required
            />
          </FormField>
        ) : (
          <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs text-blue-700">
            {selectedResident
              ? `This run will use Unit ${selectedResident.unit_number}'s saved default due day: ${previewDueDay}.`
              : "Each resident will use their saved default due day (1-28)."}
          </div>
        )}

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
