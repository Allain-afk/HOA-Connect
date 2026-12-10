import { useState } from "react";
import { ChevronDown, Receipt, Wallet } from "lucide-react";
import { StatusBadge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { FilterTabs } from "../../components/ui/FilterTabs";
import { EmptyState, ErrorState, ListSkeleton } from "../../components/ui/States";
import { focusRing } from "../../components/ui/tokens";
import { billingSummary, invoicePaid, invoiceRemaining } from "../../lib/billing";
import { PAYMENT_METHOD_LABELS, formatDate, formatPHP } from "../../lib/formatters";
import { cn } from "../../lib/utils";
import { PageHeading } from "./PortalShell";
import { isOpenInvoice } from "./portalHelpers";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "open", label: "Unpaid" },
  { value: "paid", label: "Paid" },
];

const matches = {
  all: () => true,
  open: isOpenInvoice,
  paid: (invoice) => invoice.status === "paid",
};

function Invoice({ invoice, expanded, onToggle, onPay }) {
  const open = isOpenInvoice(invoice);
  const panelId = `invoice-${invoice.id}`;
  const lines = [
    ["Dues", formatPHP(invoice.amount_due)],
    ["Late penalty", formatPHP(invoice.penalty_amount)],
    ["Invoice total", formatPHP(invoice.total_due)],
    ["Paid", formatPHP(invoicePaid(invoice))],
    ["Remaining", invoice.status === "void" ? "—" : formatPHP(invoiceRemaining(invoice))],
  ];

  return (
    <li>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={onToggle}
        className={cn("flex min-h-[4.5rem] w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 sm:px-5", focusRing, "focus-visible:ring-inset focus-visible:ring-offset-0")}
      >
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-slate-900">{invoice.period_label}</span>
          <span className="mt-0.5 block text-xs text-slate-500">Due {formatDate(invoice.due_date)}</span>
        </span>
        <span className="flex flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-4">
          <span className="text-sm font-semibold tabular-nums text-slate-900">{formatPHP(open ? invoiceRemaining(invoice) : invoice.total_due)}</span>
          <StatusBadge status={invoice.status} />
        </span>
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-slate-500 transition-transform", expanded && "rotate-180")} aria-hidden="true" />
      </button>

      {expanded && (
        <div id={panelId} className="border-t border-slate-100 bg-slate-50 px-4 py-4 sm:px-5">
          <dl className="max-w-sm space-y-1.5 text-sm">
            {lines.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="text-slate-600">{label}</dt>
                <dd className="font-medium tabular-nums text-slate-900">{value}</dd>
              </div>
            ))}
          </dl>
          {invoice.payments?.length > 0 && (
            <>
              <h2 className="mt-4 text-xs font-semibold text-slate-700">Payments received</h2>
              <ul className="mt-2 divide-y divide-slate-200 rounded-md border border-slate-200 bg-white text-sm">
                {invoice.payments.map((payment, index) => (
                  <li key={index} className="flex flex-wrap justify-between gap-2 px-3 py-2">
                    <span className="text-slate-700">
                      {formatDate(payment.paid_at)} · {PAYMENT_METHOD_LABELS[payment.payment_method] ?? payment.payment_method}
                      {payment.reference_no && <span className="block break-all font-mono text-xs text-slate-500">{payment.reference_no}</span>}
                    </span>
                    <span className="font-medium tabular-nums">{formatPHP(payment.amount_paid)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          {open && (
            <Button size="lg" className="mt-4" onClick={() => onPay(invoice.id)}>
              <Wallet className="h-4 w-4" aria-hidden="true" />
              Pay this invoice
            </Button>
          )}
        </div>
      )}
    </li>
  );
}

export function BillingView({ resident, invoices, onPay }) {
  const [filter, setFilter] = useState("all");
  const [expandedId, setExpandedId] = useState(null);
  const rows = invoices.data ?? [];
  const summary = billingSummary(rows);
  const visible = rows.filter(matches[filter]);
  const counts = Object.fromEntries(FILTERS.map(({ value }) => [value, rows.filter(matches[value]).length]));
  const ready = !invoices.isLoading && !invoices.error;

  return (
    <>
      <PageHeading title="Billing" description="Every invoice issued to your unit and the payments recorded against it." />

      <dl className="mb-5 grid gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 sm:grid-cols-3">
        {[
          ["Outstanding", formatPHP(summary.outstanding)],
          ["Paid this year", formatPHP(summary.paidThisYear)],
          ["Monthly dues", formatPHP(resident.monthly_dues)],
        ].map(([label, value]) => (
          <div key={label} className="bg-white px-4 py-3 sm:px-5 sm:py-4">
            <dt className="text-xs font-medium text-slate-600">{label}</dt>
            <dd className="mt-1 break-words font-display text-xl font-bold tabular-nums text-slate-900">{ready ? value : "—"}</dd>
          </div>
        ))}
      </dl>

      <div className="mb-3">
        <FilterTabs touch label="Filter invoices" options={FILTERS} value={filter} onChange={setFilter} counts={counts} />
      </div>

      <Card className="overflow-hidden">
        {invoices.error ? (
          <ErrorState title="Could not load invoices" error={invoices.error} onRetry={invoices.refetch} />
        ) : invoices.isLoading ? (
          <ListSkeleton label="Loading invoices" />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title={rows.length ? "No invoices in this view" : "No invoices issued"}
            description={rows.length ? undefined : "Invoices from your HOA will appear here."}
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {visible.map((invoice) => (
              <Invoice
                key={invoice.id}
                invoice={invoice}
                expanded={expandedId === invoice.id}
                onToggle={() => setExpandedId(expandedId === invoice.id ? null : invoice.id)}
                onPay={onPay}
              />
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
