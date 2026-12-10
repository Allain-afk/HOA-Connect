import { useCallback, useState } from "react";
import { Bell, Coins, FileText, Link2, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useSearchParams } from "react-router-dom";
import { AppShell } from "../../components/layout/AppShell";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Select } from "../../components/ui/Form";
import { Pagination } from "../../components/ui/Pagination";
import { EmptyState, ErrorState, ListSkeleton } from "../../components/ui/States";
import { usePageClamp } from "../../components/ui/usePageClamp";
import { StatusBadge } from "../../components/ui/Badge";
import { Table, TBody, Td, Th, THead, Tr } from "../../components/ui/Table";
import { invoiceRemaining } from "../../lib/billing";
import { formatDate, formatPHP } from "../../lib/formatters";
import { buildPayLink } from "../../lib/payLink";
import { RecordPaymentModal } from "../payments/RecordPaymentModal";
import { GenerateInvoicesModal } from "./GenerateInvoicesModal";
import { useInvoices, useSendNotification, useVoidInvoice } from "./useInvoices";

const FILTER_STATUSES = ["pending", "overdue", "partial", "paid", "void"];
const PAGE_SIZE = 20;

export default function InvoiceList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [showGenerate, setShowGenerate] = useState(false);
  const [paymentTarget, setPaymentTarget] = useState(null);
  const [rowAction, setRowAction] = useState(null);

  const filters = {
    status: searchParams.get("status") ?? "",
    month: searchParams.get("month") ?? "",
    year: searchParams.get("year") ?? "",
  };
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const setPage = useCallback(
    (next) =>
      setSearchParams(
        (current) => {
          const params = new URLSearchParams(current);
          if (next > 1) params.set("page", next);
          else params.delete("page");
          return params;
        },
        { replace: true }
      ),
    [setSearchParams]
  );

  const { data: invoicesResponse, isLoading, isFetching, error, refetch } = useInvoices({ ...filters, page, pageSize: PAGE_SIZE });
  usePageClamp(error, page, setPage);
  const invoices = invoicesResponse?.data;

  const { mutate: sendNotification, isPending: notifying } = useSendNotification();
  const { mutate: voidInvoice, isPending: voiding } = useVoidInvoice();

  const currentYear = new Date().getFullYear();
  const years = [currentYear - 1, currentYear, currentYear + 1];
  const months = [
    { v: "", l: "All months" },
    ...Array.from({ length: 12 }, (_, index) => ({
      v: index + 1,
      l: new Date(2000, index).toLocaleString("en-PH", { month: "long" }),
    })),
  ];

  const setFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    setSearchParams(next, { replace: true });
  };

  const handleNotify = (invoice) => {
    setRowAction({ id: invoice.id, type: "notify" });
    sendNotification(
      { invoiceId: invoice.id, residentId: invoice.resident_id },
      { onSettled: () => setRowAction(null) }
    );
  };

  const handleCopyPayLink = async (invoice) => {
    const url = buildPayLink(invoice.payment_token);
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Payment link copied", { description: url });
    } catch {
      toast.info("Payment link", { description: url });
    }
  };

  const handleVoid = (invoice) => {
    if (!window.confirm(`Delete invoice for ${invoice.residents?.owner_name} (${invoice.period_label})? This permanently removes the invoice and linked payment/notification records.`)) {
      return;
    }

    setRowAction({ id: invoice.id, type: "void" });
    voidInvoice(invoice.id, { onSettled: () => setRowAction(null) });
  };

  const rows = invoices ?? [];
  const total = invoicesResponse?.count ?? rows.length;
  const hasFilters = Boolean(filters.status || filters.month || filters.year);

  const rowActions = (invoice) => {
    const canCollect = ["pending", "overdue", "partial"].includes(invoice.status);
    const canNotify = ["pending", "overdue", "partial"].includes(invoice.status);
    // Invoices with posted payments stay: the payment ledger cannot be edited.
    const canVoid = ["pending", "overdue", "partial"].includes(invoice.status);
    const isNotifying = rowAction?.id === invoice.id && rowAction?.type === "notify" && notifying;
    const isVoiding = rowAction?.id === invoice.id && rowAction?.type === "void" && voiding;
    const who = `${invoice.residents?.owner_name}, ${invoice.period_label}`;

    if (!canCollect && !canNotify && !canVoid) {
      return <span className="text-xs text-slate-500">Closed</span>;
    }

    return (
      <div className="flex items-center justify-end gap-1">
        {canCollect && (
          <Button
            variant="secondary"
            size="sm"
            className="mr-1"
            aria-label={`Collect payment from ${who}`}
            onClick={() => setPaymentTarget({ residentId: invoice.resident_id, invoiceId: invoice.id })}
          >
            <Coins className="h-3.5 w-3.5" aria-hidden="true" />
            Collect
          </Button>
        )}
        {canCollect && invoice.payment_token && (
          <Button variant="ghost" size="icon" title="Copy pay link" aria-label={`Copy pay link for ${who}`} onClick={() => handleCopyPayLink(invoice)}>
            <Link2 className="h-4 w-4" aria-hidden="true" />
          </Button>
        )}
        {canNotify && (
          <Button
            variant="ghost"
            size="icon"
            title={isNotifying ? "Sending notification…" : "Send notification"}
            aria-label={`Send notification to ${who}`}
            onClick={() => handleNotify(invoice)}
            isLoading={isNotifying}
          >
            {!isNotifying && <Bell className="h-4 w-4" aria-hidden="true" />}
          </Button>
        )}
        {!canVoid && <span className="w-8 shrink-0" />}
        {canVoid && (
          <Button
            variant="danger"
            size="icon"
            title={isVoiding ? "Deleting…" : "Delete invoice"}
            aria-label={`Delete invoice for ${who}`}
            onClick={() => handleVoid(invoice)}
            isLoading={isVoiding}
          >
            {!isVoiding && <Trash2 className="h-4 w-4" aria-hidden="true" />}
          </Button>
        )}
      </div>
    );
  };

  // Shown under the amount once part of it has been paid.
  const balance = (invoice) =>
    invoice.status === "partial" ? (
      <p className="text-xs tabular-nums text-primary-700">Balance {formatPHP(invoiceRemaining(invoice))}</p>
    ) : null;

  const penalty = (invoice) =>
    invoice.penalty_amount > 0 ? (
      <span className="text-red-700">+{formatPHP(invoice.penalty_amount)}</span>
    ) : (
      <span className="text-slate-500">—</span>
    );

  const headerActions = (
    <>
      <Button variant="secondary" onClick={() => refetch()} disabled={isFetching}>
        <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} aria-hidden="true" />
        Refresh
      </Button>
      <Button onClick={() => setShowGenerate(true)}>
        <Plus className="h-4 w-4" aria-hidden="true" />
        Generate invoices
      </Button>
    </>
  );

  return (
    <AppShell
      title="Invoices"
      subtitle="Filter billing runs, trigger follow-ups, and post collections directly from the invoice register."
      actions={headerActions}
    >
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-3 sm:px-5 md:flex-row md:items-center md:justify-between">
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <Select aria-label="Filter by status" value={filters.status} onChange={(event) => setFilter("status", event.target.value)} wrapperClassName="sm:w-40">
              <option value="">All statuses</option>
              {FILTER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </Select>
            <Select aria-label="Filter by month" value={filters.month} onChange={(event) => setFilter("month", event.target.value)} wrapperClassName="sm:w-40">
              {months.map((month) => (
                <option key={month.v} value={month.v}>
                  {month.l}
                </option>
              ))}
            </Select>
            <Select aria-label="Filter by year" value={filters.year} onChange={(event) => setFilter("year", event.target.value)} wrapperClassName="sm:w-32">
              <option value="">All years</option>
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </Select>
            <Button variant="ghost" onClick={() => setSearchParams({}, { replace: true })} disabled={!hasFilters}>
              Clear filters
            </Button>
          </div>
        </div>

        {isLoading ? (
          <ListSkeleton rows={6} label="Loading invoices" />
        ) : error ? (
          <ErrorState title="Could not load invoices" error={error} onRetry={refetch} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No invoices found"
            description={hasFilters ? "No invoices match these filters." : 'Use "Generate invoices" to create a billing run.'}
          />
        ) : (
          <>
            <ul className="divide-y divide-slate-100 md:hidden">
              {rows.map((invoice) => (
                <li key={invoice.id} className="space-y-3 px-4 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{invoice.residents?.owner_name}</p>
                      <p className="text-xs text-slate-500">
                        Unit {invoice.residents?.unit_number} · {invoice.period_label}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-semibold tabular-nums text-slate-900">{formatPHP(invoice.amount_due)}</p>
                      {invoice.penalty_amount > 0 && <p className="text-xs tabular-nums">{penalty(invoice)}</p>}
                      {balance(invoice)}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={invoice.status} />
                      <span className="text-xs text-slate-500">Due {formatDate(invoice.due_date)}</span>
                    </div>
                    <div className="ml-auto">{rowActions(invoice)}</div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="hidden md:block">
              <Table>
                <THead>
                  <tr>
                    <Th>Resident</Th>
                    <Th className="hidden xl:table-cell">Period</Th>
                    <Th className="text-right">Amount due</Th>
                    <Th className="hidden text-right 2xl:table-cell">Penalty</Th>
                    <Th className="hidden xl:table-cell">Due date</Th>
                    <Th>Status</Th>
                    <Th className="hidden 2xl:table-cell">Notified</Th>
                    <Th className="text-right">Actions</Th>
                  </tr>
                </THead>
                <TBody>
                  {rows.map((invoice) => (
                    <Tr key={invoice.id}>
                      <Td>
                        <p className="font-medium text-slate-900">{invoice.residents?.owner_name}</p>
                        <p className="text-xs text-slate-500">
                          Unit {invoice.residents?.unit_number}
                          <span className="xl:hidden"> · {invoice.period_label}</span>
                        </p>
                        <p className="whitespace-nowrap text-xs text-slate-500 xl:hidden">Due {formatDate(invoice.due_date)}</p>
                      </Td>
                      <Td className="hidden whitespace-nowrap text-slate-600 xl:table-cell">{invoice.period_label}</Td>
                      <Td className="whitespace-nowrap text-right tabular-nums">
                        <p className="font-medium text-slate-900">{formatPHP(invoice.amount_due)}</p>
                        {invoice.penalty_amount > 0 && <p className="text-xs 2xl:hidden">{penalty(invoice)}</p>}
                        {balance(invoice)}
                      </Td>
                      <Td className="hidden whitespace-nowrap text-right tabular-nums 2xl:table-cell">{penalty(invoice)}</Td>
                      <Td className="hidden whitespace-nowrap text-slate-600 xl:table-cell">{formatDate(invoice.due_date)}</Td>
                      <Td>
                        <StatusBadge status={invoice.status} />
                      </Td>
                      <Td className="hidden whitespace-nowrap text-slate-600 2xl:table-cell">
                        {invoice.notified_at ? formatDate(invoice.notified_at) : "—"}
                      </Td>
                      <Td className="text-right">{rowActions(invoice)}</Td>
                    </Tr>
                  ))}
                </TBody>
              </Table>
            </div>
          </>
        )}
        {invoices && <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} noun="invoices" />}
      </Card>

      <GenerateInvoicesModal open={showGenerate} onClose={() => setShowGenerate(false)} />
      <RecordPaymentModal
        key={paymentTarget?.invoiceId ?? "invoice-payment-closed"}
        open={!!paymentTarget}
        onClose={() => setPaymentTarget(null)}
        defaultResidentId={paymentTarget?.residentId}
        defaultInvoiceId={paymentTarget?.invoiceId}
      />
    </AppShell>
  );
}
