import { useState } from "react";
import { Bell, Coins, Link2, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useSearchParams } from "react-router-dom";
import { AppShell } from "../../components/layout/AppShell";
import { Card, CardContent } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Select } from "../../components/ui/Form";
import {
  EmptyState,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/Table";
import { Badge } from "../../components/ui/Badge";
import { formatDate, formatPHP } from "../../lib/formatters";
import { buildPayLink } from "../../lib/payLink";
import { RecordPaymentModal } from "../payments/RecordPaymentModal";
import { GenerateInvoicesModal } from "./GenerateInvoicesModal";
import { useInvoices, useSendNotification, useVoidInvoice } from "./useInvoices";

const FILTER_STATUSES = ["pending", "overdue", "partial", "paid", "void"];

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

  const { data: invoicesResponse, isLoading, refetch } = useInvoices(filters);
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

  const headerActions = (
    <>
      <Button variant="outline" size="sm" onClick={() => refetch()}>
        <RefreshCw className="h-4 w-4" />
        Refresh
      </Button>
      <Button size="sm" onClick={() => setShowGenerate(true)}>
        <Plus className="h-4 w-4" />
        Generate Invoices
      </Button>
    </>
  );

  return (
    <AppShell
      title="Invoices"
      subtitle="Filter billing runs, trigger follow-ups, and post collections directly from the invoice register."
      actions={headerActions}
    >
      <div className="space-y-5">
        <Card className="border-slate-200/80 shadow-sm">
          <CardContent className="space-y-4 p-4 sm:p-5">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Filters</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Narrow the invoice register by status or billing period.
                </p>
              </div>

              <div className="grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap">
                <Select value={filters.status} onChange={(event) => setFilter("status", event.target.value)} className="w-full sm:w-36">
                  <option value="">All statuses</option>
                  {FILTER_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </option>
                  ))}
                </Select>
                <Select value={filters.month} onChange={(event) => setFilter("month", event.target.value)} className="w-full sm:w-40">
                  {months.map((month) => (
                    <option key={month.v} value={month.v}>
                      {month.l}
                    </option>
                  ))}
                </Select>
                <Select value={filters.year} onChange={(event) => setFilter("year", event.target.value)} className="w-full sm:w-32">
                  <option value="">All years</option>
                  {years.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </Select>
                <Button variant="ghost" size="sm" className="w-full sm:w-auto" onClick={() => setSearchParams({}, { replace: true })}>
                  Clear
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── MOBILE: card list ─────────────────────────────────────── */}
        <div className="space-y-3 sm:hidden">
          {isLoading ? (
            [...Array(4)].map((_, index) => (
              <Skeleton key={index} className="h-32 w-full rounded-2xl" />
            ))
          ) : (invoices ?? []).length === 0 ? (
            <Card className="border-slate-200/80 shadow-sm">
              <CardContent className="p-0">
                <EmptyState
                  title="No invoices found"
                  description='Use "Generate Invoices" to create a billing run.'
                />
              </CardContent>
            </Card>
          ) : (
            (invoices ?? []).map((invoice) => {
              const canCollect = ["pending", "overdue", "partial"].includes(invoice.status);
              const canNotify = ["pending", "overdue", "partial"].includes(invoice.status);
              const canVoid = ["pending", "overdue", "partial"].includes(invoice.status);
              const isNotifying = rowAction?.id === invoice.id && rowAction?.type === "notify" && notifying;
              const isVoiding = rowAction?.id === invoice.id && rowAction?.type === "void" && voiding;
              const hasActions = canCollect || canNotify || canVoid;

              return (
                <Card key={invoice.id} className="overflow-hidden border-slate-200/80 shadow-sm">
                  <CardContent className="space-y-3 p-4">
                    {/* Header: unit + owner + status */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono text-sm font-semibold text-foreground">
                          Unit {invoice.residents?.unit_number}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {invoice.residents?.owner_name}
                        </p>
                      </div>
                      <Badge status={invoice.status} />
                    </div>

                    {/* Amount + dates */}
                    <div className="space-y-1 border-t border-slate-100 pt-3 text-xs">
                      <div className="flex items-baseline justify-between">
                        <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                          Amount due
                        </span>
                        <span className="text-base font-semibold text-foreground">
                          {formatPHP(invoice.amount_due)}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between">
                        <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                          Period
                        </span>
                        <span className="text-foreground">{invoice.period_label}</span>
                      </div>
                      <div className="flex items-baseline justify-between">
                        <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                          Due
                        </span>
                        <span className="text-foreground">{formatDate(invoice.due_date)}</span>
                      </div>
                      {invoice.penalty_amount > 0 && (
                        <div className="flex items-baseline justify-between">
                          <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                            Penalty
                          </span>
                          <span className="font-semibold text-red-500">+{formatPHP(invoice.penalty_amount)}</span>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    {hasActions ? (
                      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                        {canCollect && (
                          <Button
                            variant="blue-soft"
                            size="sm"
                            className="h-8 flex-1"
                            onClick={() =>
                              setPaymentTarget({
                                residentId: invoice.resident_id,
                                invoiceId: invoice.id,
                              })
                            }
                          >
                            <Coins className="h-3.5 w-3.5" />
                            Collect
                          </Button>
                        )}
                        {canCollect && invoice.payment_token && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 w-8 shrink-0 p-0"
                            title="Copy pay link"
                            onClick={() => handleCopyPayLink(invoice)}
                          >
                            <Link2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {canNotify && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 w-8 shrink-0 p-0"
                            title={isNotifying ? "Sending notification…" : "Send notification"}
                            onClick={() => handleNotify(invoice)}
                            disabled={isNotifying}
                          >
                            <Bell className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {canVoid && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 w-8 shrink-0 p-0 text-red-600 hover:bg-red-50 hover:text-red-700"
                            title={isVoiding ? "Deleting…" : "Delete invoice"}
                            onClick={() => handleVoid(invoice)}
                            disabled={isVoiding}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    ) : (
                      <div className="border-t border-slate-100 pt-3 text-center text-xs font-medium text-slate-400">
                        Closed
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {/* ── TABLET / DESKTOP: table ───────────────────────────────── */}
        <Card className="hidden overflow-hidden border-slate-200/80 shadow-sm sm:block">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="space-y-3 p-5">
                {[...Array(6)].map((_, index) => (
                  <Skeleton key={index} className="h-10 w-full" />
                ))}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Unit</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead className="hidden md:table-cell">Period</TableHead>
                    <TableHead>Amount Due</TableHead>
                    <TableHead className="hidden lg:table-cell">Penalty</TableHead>
                    <TableHead className="hidden md:table-cell">Due Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden xl:table-cell">Notified</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(invoices ?? []).length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9}>
                        <EmptyState
                          title="No invoices found"
                          description='Use "Generate Invoices" to create a billing run.'
                        />
                      </TableCell>
                    </TableRow>
                  ) : (
                    (invoices ?? []).map((invoice) => {
                      const canCollect = ["pending", "overdue", "partial"].includes(invoice.status);
                      const canNotify = ["pending", "overdue", "partial"].includes(invoice.status);
                      const canVoid = ["pending", "overdue", "partial"].includes(invoice.status);
                      const isNotifying = rowAction?.id === invoice.id && rowAction?.type === "notify" && notifying;
                      const isVoiding = rowAction?.id === invoice.id && rowAction?.type === "void" && voiding;

                      return (
                        <TableRow key={invoice.id}>
                          <TableCell className="font-mono font-medium">{invoice.residents?.unit_number}</TableCell>
                          <TableCell>{invoice.residents?.owner_name}</TableCell>
                          <TableCell className="hidden text-muted-foreground md:table-cell">{invoice.period_label}</TableCell>
                          <TableCell className="font-semibold">{formatPHP(invoice.amount_due)}</TableCell>
                          <TableCell className="hidden lg:table-cell">
                            {invoice.penalty_amount > 0 ? (
                              <span className="text-red-500">+{formatPHP(invoice.penalty_amount)}</span>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </TableCell>
                          <TableCell className="hidden text-muted-foreground md:table-cell">{formatDate(invoice.due_date)}</TableCell>
                          <TableCell>
                            <Badge status={invoice.status} />
                          </TableCell>
                          <TableCell className="hidden text-xs text-muted-foreground xl:table-cell">
                            {invoice.notified_at ? formatDate(invoice.notified_at) : "-"}
                          </TableCell>
                          <TableCell className="py-4 text-right">
                            <div className="flex flex-wrap items-center justify-end gap-2">
                              {canCollect && (
                                <Button
                                  variant="blue-soft"
                                  size="sm"
                                  title="Collect payment"
                                  onClick={() =>
                                    setPaymentTarget({
                                      residentId: invoice.resident_id,
                                      invoiceId: invoice.id,
                                    })
                                  }
                                >
                                  <Coins className="h-3.5 w-3.5" />
                                  Collect
                                </Button>
                              )}
                              {canCollect && invoice.payment_token && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  title="Copy pay link"
                                  onClick={() => handleCopyPayLink(invoice)}
                                >
                                  <Link2 className="h-3.5 w-3.5" />
                                  Pay link
                                </Button>
                              )}
                              {canNotify && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  title="Send notification"
                                  onClick={() => handleNotify(invoice)}
                                  disabled={isNotifying}
                                >
                                  <Bell className="h-3.5 w-3.5" />
                                  {isNotifying ? "Sending..." : "Notify"}
                                </Button>
                              )}
                              {canVoid && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  title="Delete invoice"
                                  className="text-red-600 hover:bg-red-50 hover:text-red-700"
                                  onClick={() => handleVoid(invoice)}
                                  disabled={isVoiding}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  {isVoiding ? "Deleting..." : "Delete"}
                                </Button>
                              )}
                              {!canCollect && !canNotify && !canVoid && (
                                <span className="text-xs font-medium text-slate-400">Closed</span>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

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
