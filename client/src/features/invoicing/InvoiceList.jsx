import { useState } from "react";
import { Plus, RefreshCw, Filter } from "lucide-react";
import { AppShell } from "../../components/layout/AppShell";
import { Button } from "../../components/ui/Button";
import { Select } from "../../components/ui/Form";
import { Card, CardContent } from "../../components/ui/Card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, EmptyState, Skeleton } from "../../components/ui/Table";
import { Badge } from "../../components/ui/Badge";
import { Modal } from "../../components/ui/Modal";
import { useInvoices, useGenerateInvoices } from "./useInvoices";
import { formatPHP, formatDate } from "../../lib/formatters";
import { GenerateInvoicesModal } from "./GenerateInvoicesModal";

const STATUSES = ["", "pending", "paid", "overdue", "partial", "void"];

export default function InvoiceList() {
  const [filters, setFilters] = useState({ status: "", month: "", year: "" });
  const [showGenerate, setShowGenerate] = useState(false);
  const { data: invoices, isLoading, refetch } = useInvoices(filters);

  const currentYear = new Date().getFullYear();
  const years = [currentYear, currentYear - 1, currentYear + 1];
  const months = [
    { v: "", l: "All months" },
    ...Array.from({ length: 12 }, (_, i) => ({
      v: i + 1,
      l: new Date(2000, i).toLocaleString("en-PH", { month: "long" }),
    })),
  ];

  return (
    <AppShell title="Invoices">
      <div className="space-y-4">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <Select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="w-32"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s ? s.charAt(0).toUpperCase() + s.slice(1) : "All status"}</option>
              ))}
            </Select>
            <Select
              value={filters.month}
              onChange={(e) => setFilters({ ...filters, month: e.target.value })}
              className="w-36"
            >
              {months.map((m) => <option key={m.v} value={m.v}>{m.l}</option>)}
            </Select>
            <Select
              value={filters.year}
              onChange={(e) => setFilters({ ...filters, year: e.target.value })}
              className="w-28"
            >
              <option value="">All years</option>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </Select>
            <Button variant="ghost" size="sm" onClick={() => refetch()}>
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          </div>
          <Button onClick={() => setShowGenerate(true)} size="sm">
            <Plus className="h-4 w-4" />
            Generate Invoices
          </Button>
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-5 space-y-3">
                {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Unit</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead>Amount Due</TableHead>
                    <TableHead>Penalty</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Notified</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(invoices ?? []).length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8}>
                        <EmptyState
                          title="No invoices found"
                          description='Use "Generate Invoices" to create monthly billing.'
                        />
                      </TableCell>
                    </TableRow>
                  ) : (
                    (invoices ?? []).map((inv) => (
                      <TableRow key={inv.id}>
                        <TableCell className="font-mono font-medium">{inv.residents?.unit_number}</TableCell>
                        <TableCell>{inv.residents?.owner_name}</TableCell>
                        <TableCell className="text-muted-foreground">{inv.period_label}</TableCell>
                        <TableCell>{formatPHP(inv.amount_due)}</TableCell>
                        <TableCell>
                          {inv.penalty_amount > 0 ? (
                            <span className="text-red-500">+{formatPHP(inv.penalty_amount)}</span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-muted-foreground">{formatDate(inv.due_date)}</TableCell>
                        <TableCell><Badge status={inv.status} /></TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {inv.notified_at ? formatDate(inv.notified_at) : "—"}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <GenerateInvoicesModal open={showGenerate} onClose={() => setShowGenerate(false)} />
    </AppShell>
  );
}
