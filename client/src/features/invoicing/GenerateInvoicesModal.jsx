import { useState } from "react";
import { Loader2, Zap } from "lucide-react";
import { Modal } from "../../components/ui/Modal";
import { Button } from "../../components/ui/Button";
import { Select, FormField } from "../../components/ui/Form";
import { useGenerateInvoices } from "./useInvoices";

export function GenerateInvoicesModal({ open, onClose }) {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [result, setResult] = useState(null);
  const { mutate: generate, isPending } = useGenerateInvoices();

  const PENALTY_NOTE = "A fixed ₱5.00 penalty will be auto-applied to overdue invoices from previous periods.";

  const months = Array.from({ length: 12 }, (_, i) => ({
    v: i + 1,
    l: new Date(2000, i).toLocaleString("en-PH", { month: "long" }),
  }));
  const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

  const handleGenerate = () => {
    setResult(null);
    generate(
      { month: Number(month), year: Number(year) },
      {
        onSuccess: (res) => setResult(res),
        onError: (err) => setResult({ error: err.message }),
      }
    );
  };

  const handleClose = () => {
    setResult(null);
    onClose();
  };

  return (
    <Modal open={open} onClose={handleClose} title="Generate Monthly Invoices" size="sm">
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          This will create invoices for all <strong>active residents</strong> for the selected billing period.
          Duplicate invoices for the same period are automatically skipped.
        </p>

        <div className="grid grid-cols-2 gap-3">
          <FormField label="Month">
            <Select value={month} onChange={(e) => setMonth(e.target.value)}>
              {months.map((m) => <option key={m.v} value={m.v}>{m.l}</option>)}
            </Select>
          </FormField>
          <FormField label="Year">
            <Select value={year} onChange={(e) => setYear(e.target.value)}>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </Select>
          </FormField>
        </div>

        <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs text-amber-800">
          <strong>Penalty Rule:</strong> {PENALTY_NOTE}
        </div>

        {result && !result.error && (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2.5 text-sm text-emerald-800">
            ✅ Generated <strong>{result.created}</strong> invoices.{" "}
            {result.skipped > 0 && <span>{result.skipped} already existed and were skipped.</span>}
          </div>
        )}
        {result?.error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2.5 text-sm text-red-800">
            ❌ {result.error}
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <Button variant="outline" onClick={handleClose} className="flex-1">Cancel</Button>
          <Button onClick={handleGenerate} disabled={isPending} className="flex-1">
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
            {isPending ? "Generating..." : "Generate"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
