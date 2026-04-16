import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { FormField, Input, Select, Textarea } from "../../components/ui/Form";
import { Modal } from "../../components/ui/Modal";
import { formatPHP } from "../../lib/formatters";
import { useAuthStore } from "../../store/authStore";
import { useInvoices } from "../invoicing/useInvoices";
import { useResidents } from "../residents/useResidents";
import { useRecordPayment } from "./usePayments";

const METHODS = ["cash", "gcash", "bank_transfer", "paymongo", "xendit", "other"];

function createDefaultForm(defaultResidentId = "", defaultInvoiceId = "") {
  return {
    resident_id: defaultResidentId,
    invoice_id: defaultInvoiceId,
    amount_paid: "",
    payment_method: "cash",
    reference_no: "",
    notes: "",
  };
}

export function RecordPaymentModal({
  open,
  onClose,
  defaultResidentId = "",
  defaultInvoiceId = "",
}) {
  const { profile } = useAuthStore();
  const [form, setForm] = useState(() => createDefaultForm(defaultResidentId, defaultInvoiceId));
  const [error, setError] = useState("");

  const { data: residents } = useResidents();
  const { data: invoices } = useInvoices(
    form.resident_id ? { residentId: form.resident_id } : {},
    { enabled: !!form.resident_id }
  );
  const { mutate: record, isPending } = useRecordPayment();

  const unpaidInvoices = (invoices ?? []).filter((invoice) =>
    ["pending", "overdue", "partial"].includes(invoice.status)
  );
  const selectedInvoice = unpaidInvoices.find((invoice) => invoice.id === form.invoice_id);
  const displayedAmount =
    form.amount_paid || (selectedInvoice ? String(selectedInvoice.total_due ?? "") : "");

  const handleSubmit = (event) => {
    event.preventDefault();
    setError("");

    if (!form.invoice_id) {
      setError("Please select an invoice.");
      return;
    }

    const amount = parseFloat(displayedAmount);
    if (!amount || amount <= 0) {
      setError("Enter a valid amount.");
      return;
    }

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
          setForm(createDefaultForm());
          onClose();
        },
        onError: (recordError) => setError(recordError.message),
      }
    );
  };

  const field = (key) => ({
    value: form[key],
    onChange: (event) => setForm({ ...form, [key]: event.target.value }),
  });

  return (
    <Modal open={open} onClose={onClose} title="Record Payment" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Resident">
          <Select
            value={form.resident_id}
            onChange={(event) =>
              setForm({
                ...form,
                resident_id: event.target.value,
                invoice_id: "",
                amount_paid: "",
              })
            }
            required
          >
            <option value="">- Select resident -</option>
            {(residents ?? [])
              .filter((resident) => resident.status === "active")
              .map((resident) => (
                <option key={resident.id} value={resident.id}>
                  Unit {resident.unit_number} - {resident.owner_name}
                </option>
              ))}
          </Select>
        </FormField>

        {form.resident_id && (
          <FormField label="Invoice">
            <Select
              value={form.invoice_id}
              onChange={(event) =>
                setForm({ ...form, invoice_id: event.target.value, amount_paid: "" })
              }
              required
            >
              <option value="">- Select invoice -</option>
              {unpaidInvoices.map((invoice) => (
                <option key={invoice.id} value={invoice.id}>
                  {invoice.period_label} - {formatPHP(invoice.total_due)} [{invoice.status}]
                </option>
              ))}
            </Select>
          </FormField>
        )}

        {selectedInvoice && (
          <div className="space-y-1 rounded-lg bg-muted px-3 py-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Invoice total</span>
              <span className="font-semibold">{formatPHP(selectedInvoice.total_due)}</span>
            </div>
            {selectedInvoice.penalty_amount > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Penalty included</span>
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
          <FormField label="Amount Paid (PHP)">
            <Input
              id="amount_paid"
              type="number"
              min="1"
              step="0.01"
              placeholder="0.00"
              required
              value={displayedAmount}
              onChange={(event) => setForm({ ...form, amount_paid: event.target.value })}
            />
          </FormField>
          <FormField label="Payment Method">
            <Select {...field("payment_method")}>
              {METHODS.map((method) => (
                <option key={method} value={method}>
                  {method.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase())}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <FormField label="Reference / Receipt No. (optional)">
          <Input
            id="reference_no"
            placeholder="e.g. GCash ref, bank receipt"
            {...field("reference_no")}
          />
        </FormField>

        <FormField label="Notes (optional)">
          <Textarea id="notes" placeholder="Any remarks..." {...field("notes")} />
        </FormField>

        {error && (
          <div className="rounded-md border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-700">
          The invoice status updates automatically after saving. Full balance becomes
          <strong> Paid</strong>; any remaining balance becomes <strong>Partial</strong>.
        </div>

        <div className="flex gap-2 pt-1">
          <Button type="button" variant="outline" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button type="submit" disabled={isPending} className="flex-1">
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {isPending ? "Saving..." : "Record Payment"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
