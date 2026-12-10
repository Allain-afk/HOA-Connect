import { createElement } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileText,
  LayoutDashboard,
  TrendingUp,
  Users,
} from "lucide-react";
import { cn } from "../../../lib/utils";
import { Brand } from "../../../components/public/Brand";
import { CollectionBars } from "./CollectionBars";

/* A static likeness of the admin Financial Dashboard. Same labels as the real
   screen, sample numbers only. */

const NAV = [
  { icon: LayoutDashboard, label: "Dashboard", active: true },
  { icon: FileText, label: "Invoices" },
  { icon: Users, label: "Residents" },
  { icon: CreditCard, label: "Payments" },
  { icon: ClipboardList, label: "Visitor Logs" },
];

const KPIS = [
  { icon: TrendingUp, label: "Total Collected", value: "₱248,500", tone: "bg-primary-50 text-primary-700" },
  { icon: CheckCircle2, label: "Collection Rate", value: "78%", tone: "bg-teal-50 text-teal-700" },
  { icon: AlertCircle, label: "Overdue Invoices", value: "6", tone: "bg-red-50 text-red-700" },
  { icon: FileText, label: "Pending Invoices", value: "14", tone: "bg-amber-50 text-amber-700" },
];

const RECENT = [
  { unit: "Block 4, Lot 12", method: "GCash", amount: "₱3,500" },
  { unit: "Block 2, Lot 7", method: "Maya", amount: "₱3,500" },
  { unit: "Block 6, Lot 3", method: "Cash", amount: "₱1,750" },
];

export function DashboardPreview() {
  return (
    <figure>
      <div
        role="img"
        aria-label="Preview of the HOA-Connect financial dashboard with sample collections, invoice counts, and recent payments"
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-elevated"
      >
        <div className="flex" aria-hidden>
          <div className="hidden w-40 shrink-0 overflow-hidden border-r border-slate-200 p-3 sm:block">
            <Brand className="origin-left scale-[0.8]" />
            <ul className="mt-4 space-y-1">
              {NAV.map(({ icon, label, active }) => (
                <li
                  key={label}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium",
                    active ? "bg-primary-50 text-primary-700" : "text-slate-500"
                  )}
                >
                  {createElement(icon, { className: "h-3.5 w-3.5" })}
                  {label}
                </li>
              ))}
            </ul>
          </div>

          <div className="min-w-0 flex-1 bg-slate-50 p-3 sm:p-4">
            <p className="font-display text-sm font-bold text-slate-900">Financial Dashboard</p>

            <div className="mt-3 grid grid-cols-2 gap-2">
              {KPIS.map(({ icon, label, value, tone }) => (
                <div key={label} className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-2.5 sm:p-3">
                  <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", tone)}>
                    {createElement(icon, { className: "h-4 w-4" })}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[10px] text-slate-500 sm:text-[11px]">{label}</span>
                    <span className="block text-sm font-bold tabular-nums text-slate-900 sm:text-base">{value}</span>
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-2 rounded-xl border border-slate-200 bg-white p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-900">Monthly Collections</p>
                <p className="flex items-center gap-3 text-[10px] text-slate-500">
                  <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-primary-600" />Collected</span>
                  <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-primary-100" />Expected</span>
                </p>
              </div>
              <CollectionBars className="mt-3 h-28" />
            </div>

            <div className="mt-2 rounded-xl border border-slate-200 bg-white px-3 py-1">
              <ul className="divide-y divide-slate-100">
                {RECENT.map(({ unit, method, amount }) => (
                  <li key={unit} className="flex items-center gap-2 py-2 text-xs">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                    <span className="min-w-0 flex-1 truncate font-medium text-slate-900">{unit}</span>
                    <span className="text-slate-500">{method}</span>
                    <span className="w-14 text-right font-semibold tabular-nums text-slate-900">{amount}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-xs text-slate-500">Product preview with sample data.</figcaption>
    </figure>
  );
}
