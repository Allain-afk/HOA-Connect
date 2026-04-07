import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Modal } from "../../components/ui/Modal";
import { Button } from "../../components/ui/Button";
import { Input, Select, FormField, Textarea } from "../../components/ui/Form";
import { useRecordPayment } from "./usePayments";
import { useResidents } from "../residents/useResidents";
import { useInvoices } from "../invoicing/useInvoices";
import { formatPHP } from "../../lib/formatters";
import { Badge } from "../../components/ui/Badge";
import { useAuthStore } from "../../store/authStore";

const METHODS = ["cash", "gcash", "bank_transfer", "paymongo", "xendit", "other"];

export function RecordPaymentModal({ open, onClose }) {
  const { profile } = useAuthStore();
  const [form, setForm] = useState({
    resident_id: "", invoice_id: "", amount_paid: "", payment_method: "cash",
    reference_no: "", notes: "",
  });
  const [error, setError] = useState("");

  const { data: residents } = useResidents();
  const { data: invoices } = useInvoices(
    form.resident_id ? { residentId: form.resident_id, status: "pending" } : {}
  );
  const { mutate: record, isPending } = useRecordPayment();

  const unpaidInvoices = (invoices ?? []).filter((inv) =>
    ["pending", "overdue", "partial"].includes(inv.status)
  );

  const selectedInvoice = (invoices ?? []).find((i) => i.id === form.invoice_id);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    if (!form.invoice_id) { setError("Please select an invoice."); return; }
    const amount = parseFloat(form.amount_paid);
    if (!amount || amount <= 0) { setError("Enter a valid amount."); return; }

    record(
      {
        invoice_id: form.invoice_id,
        resident_id: form.resident_id,
        amount_paid: amount,
        payment_method: form.payment_method,
        reference_no: form.reference_no || null,
        notes: form.notes || null,
        recorded_by: profile?.full_name ?? "admin",
      },
      {
        onSuccess: () => {
          setForm({ resident_id: "", invoice_id: "", amount_paid: "", payment_method: "cash", reference_no: "", notes: "" });
          onClose();
        },
        onError: (err) => setError(err.message),
      }
    );
  };

  const field = (key) => ({
    value: form[key],
    onChange: (e) => setForm({ ...form, [key]: e.target.value }),
  });

  return (
    <Modal open={open} onClose={onClose} title="Record Payment" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">

        <FormField label="Resident">
          <Select
            value={form.resident_id}
            onChange={(e) => setForm({ ...form, resident_id: e.target.value, invoice_id: "" })}
            required
          >
            <option value="">— Select resident —</option>
            {(residents ?? [])
              .filter((r) => r.status === "active")
              .map((r) => (
                <option key={r.id} value={r.id}>Unit {r.unit_number} — {r.owner_name}</option>
              ))}
          </Select>
        </FormField>

        {form.resident_id && (
          <FormField label="Invoice">
            <Select value={form.invoice_id} onChange={(e) => setForm({ ...form, invoice_id: e.target.value })} required>
              <option value="">— Select invoice —</option>
              {unpaidInvoices.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.period_label} — {formatPHP(inv.total_due)} [{inv.status}]
                </option>
              ))}
            </Select>
          </FormField>
        )}

        {selectedInvoice && (
          <div className="rounded-lg bg-muted px-3 py-2.5 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Invoice Total</span>
              <span className="font-semibold">{formatPHP(selectedInvoice.total_due)}</span>
            </div>
            {selectedInvoice.penalty_amount > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Includes penalty</span>
                <span className="text-red-500">{formatPHP(selectedInvoice.penalty_amount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Status</span>
              <Badge status={selectedInvoice.status} />
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <FormField label="Amount Paid (₱)">
            <Input id="amount_paid" type="number" min="1" step="0.01" placeholder="0.00" required {...field("amount_paid")} />
          </FormField>
          <FormField label="Payment Method">
            <Select {...field("payment_method")}>
              {METHODS.map((m) => (
                <option key={m} value={m}>{m.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}</option>
              ))}
            </Select>
          </FormField>
        </div>

        <FormField label="Reference / Receipt No. (optional)">
          <Input id="reference_no" placeholder="e.g. GCash ref, bank receipt" {...field("reference_no")} />
        </FormField>

        <FormField label="Notes (optional)">
          <Textarea id="notes" placeholder="Any remarks..." {...field("notes")} />
        </FormField>

        {error && (
          <div className="rounded-md bg-destructive/10 border border-destructive/20 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 text-xs text-blue-700">
          💡 The invoice status will be auto-updated after saving (full payment → <strong>Paid</strong>, partial → <strong>Partial</strong>).
        </div>

        <div className="flex gap-2 pt-1">
          <Button type="button" variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
          <Button type="submit" disabled={isPending} className="flex-1">
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {isPending ? "Saving..." : "Record Payment"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
