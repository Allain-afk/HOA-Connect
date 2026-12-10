import { useMemo, useState } from "react";
import { StatusBadge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Callout } from "../../components/ui/Callout";
import { Field, Input, Select, Textarea } from "../../components/ui/Form";
import { sortInvoicesByClosestPeriod } from "../../lib/invoiceSelection";
import { Modal, ModalActions } from "../../components/ui/Modal";
import { invoicePaid as getInvoicePaidSoFar, invoiceRemaining as getInvoiceRemainingDue } from "../../lib/billing";
import { formatPHP } from "../../lib/formatters";
import { useAuthStore } from "../../store/authStore";
import { useOpenInvoices } from "../invoicing/useInvoices";
import { useResidentOptions } from "../residents/useResidents";
import { useRecordPayment } from "./usePayments";

const METHODS = ["cash", "gcash", "maya", "bpi", "bank_transfer", "paymongo", "xendit", "other"];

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

  const { data: residents } = useResidentOptions({ enabled: open });
  const { data: invoices } = useOpenInvoices(open ? form.resident_id : "");

  const { mutate: record, isPending } = useRecordPayment();

  const unpaidInvoices = useMemo(
    () => (invoices ?? []).filter((invoice) => getInvoiceRemainingDue(invoice) > 0),
    [invoices]
  );
  const sortedUnpaidInvoices = useMemo(
    () => sortInvoicesByClosestPeriod(unpaidInvoices),
    [unpaidInvoices]
  );
  const selectedInvoiceId =
    form.resident_id && sortedUnpaidInvoices.length > 0
      ? sortedUnpaidInvoices.some((invoice) => invoice.id === form.invoice_id)
        ? form.invoice_id
        : sortedUnpaidInvoices[0].id
      : "";
  const selectedInvoice = sortedUnpaidInvoices.find((invoice) => invoice.id === selectedInvoiceId);
  const selectedInvoicePaidSoFar = selectedInvoice ? getInvoicePaidSoFar(selectedInvoice) : 0;
  const selectedInvoiceRemaining = selectedInvoice ? getInvoiceRemainingDue(selectedInvoice) : 0;
  const displayedAmount =
    form.amount_paid || (selectedInvoice ? String(selectedInvoiceRemaining) : "");

  const handleSubmit = (event) => {
    event.preventDefault();
    setError("");

    if (!selectedInvoiceId) {
      setError("Please select an invoice.");
      return;
    }

    const amount = parseFloat(displayedAmount);
    if (!amount || amount <= 0) {
      setError("Enter a valid amount.");
      return;
    }

    if (selectedInvoice && amount > selectedInvoiceRemaining) {
      setError(`Amount exceeds remaining due of ${formatPHP(selectedInvoiceRemaining)}.`);
      return;
    }

    record(
      {
        invoice_id: selectedInvoiceId,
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
    <Modal open={open} onClose={onClose} title="Record payment" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Resident">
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
              // Keep a preselected resident even if inactive, so their balance can be collected.
              .filter((resident) => resident.status === "active" || resident.id === defaultResidentId)
              .map((resident) => (
                <option key={resident.id} value={resident.id}>
                  Unit {resident.unit_number} - {resident.owner_name}
                </option>
              ))}
          </Select>
        </Field>

        {form.resident_id && (
          <Field label="Invoice">
            <Select
              value={selectedInvoiceId}
              onChange={(event) =>
                setForm({ ...form, invoice_id: event.target.value, amount_paid: "" })
              }
              required
            >
              <option value="">- Select invoice -</option>
              {sortedUnpaidInvoices.map((invoice) => (
                <option key={invoice.id} value={invoice.id}>
                  {invoice.period_label} - Remaining {formatPHP(getInvoiceRemainingDue(invoice))} [{invoice.status}]
                </option>
              ))}
            </Select>
          </Field>
        )}

        {selectedInvoice && (
          <div className="space-y-1.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 text-[13px] tabular-nums">
            <div className="flex justify-between">
              <span className="text-slate-600">Invoice total</span>
              <span className="font-semibold">{formatPHP(selectedInvoice.total_due)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Paid so far</span>
              <span className="font-semibold text-teal-700">{formatPHP(selectedInvoicePaidSoFar)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Remaining due</span>
              <span className="font-semibold text-amber-700">{formatPHP(selectedInvoiceRemaining)}</span>
            </div>
            {selectedInvoice.penalty_amount > 0 && (
              <div className="flex justify-between">
                <span className="text-slate-600">Penalty included</span>
                <span className="text-red-700">{formatPHP(selectedInvoice.penalty_amount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-600">Status</span>
              <StatusBadge status={selectedInvoice.status} />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
          <Field label="Amount paid (PHP)">
            <Input
              id="amount_paid"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="0.00"
              required
              value={displayedAmount}
              onChange={(event) => setForm({ ...form, amount_paid: event.target.value })}
            />
          </Field>
          <Field label="Payment method">
            <Select {...field("payment_method")}>
              {METHODS.map((method) => (
                <option key={method} value={method}>
                  {method.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase())}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="Reference / receipt no." optional>
          <Input
            id="reference_no"
            placeholder="e.g. GCash ref, bank receipt"
            {...field("reference_no")}
          />
        </Field>

        <Field label="Notes" optional>
          <Textarea id="notes" placeholder="Any remarks..." {...field("notes")} />
        </Field>

        {error && <Callout tone="danger">{error}</Callout>}

        <Callout>
          The invoice status updates automatically after saving. Full balance becomes
          <strong> Paid</strong>; any remaining balance becomes <strong>Partial</strong>. Payments above the remaining due are blocked.
        </Callout>

        <ModalActions>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isPending}>
            {isPending ? "Saving..." : "Record payment"}
          </Button>
        </ModalActions>
      </form>
    </Modal>
  );
}
