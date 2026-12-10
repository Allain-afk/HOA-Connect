import { createElement } from "react";
import {
  BarChart3,
  CheckCircle2,
  CreditCard,
  QrCode,
  Receipt,
  Shield,
  Users,
} from "lucide-react";
import { cn } from "../../../lib/utils";
import { container } from "../../../components/public/styles";
import { CollectionBars } from "./CollectionBars";
import { SectionHeading } from "./SectionHeading";

function Tile({ icon, title, desc, dark, className, children }) {
  return (
    <article
      className={cn(
        "public-card flex min-w-0 flex-col gap-6 rounded-2xl border p-6 sm:p-7",
        dark ? "border-slate-900 bg-slate-900" : "border-slate-200 bg-white shadow-sm",
        className
      )}
    >
      <div>
        <span
          className={cn(
            "flex h-10 w-10 items-center justify-center rounded-lg",
            dark ? "bg-white/10 text-teal-300" : "bg-primary-50 text-primary-600"
          )}
        >
          {createElement(icon, { className: "h-5 w-5", "aria-hidden": true })}
        </span>
        <h3 className={cn("mt-4 text-lg font-bold", dark ? "text-white" : "text-slate-900")}>{title}</h3>
        <p className={cn("mt-1.5 text-sm leading-relaxed", dark ? "text-slate-300" : "text-slate-500")}>{desc}</p>
      </div>
      {/* Previews are decorative: the description above carries the meaning. */}
      <div className="mt-auto min-w-0" aria-hidden>{children}</div>
    </article>
  );
}

function Pill({ tone = "teal", children }) {
  const tones = {
    teal: "bg-teal-50 text-teal-800",
    amber: "bg-amber-50 text-amber-800",
    red: "bg-red-50 text-red-800",
  };
  return <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", tones[tone])}>{children}</span>;
}

const panel = "rounded-xl border border-slate-200 bg-slate-50";

function AnalyticsPreview() {
  return (
    <div className={cn(panel, "grid gap-5 p-4 sm:grid-cols-[150px_1fr]")}>
      <div className="flex justify-between gap-4 sm:flex-col">
        <div>
          <p className="text-xs text-slate-500">Total Collected</p>
          <p className="text-xl font-bold tabular-nums text-slate-900">₱248,500</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Collection Rate</p>
          <p className="text-xl font-bold tabular-nums text-teal-700">78%</p>
        </div>
      </div>
      <CollectionBars className="h-32" />
    </div>
  );
}

function PaymentsPreview() {
  return (
    <div className={cn(panel, "p-4")}>
      <p className="text-xs text-slate-500">Sample checkout · demo only</p>
      <p className="text-2xl font-bold tabular-nums text-slate-900">₱3,500.00</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {["GCash", "Maya", "BPI"].map((method, index) => (
          <span
            key={method}
            className={cn(
              "rounded-lg border bg-white py-2 text-center text-xs font-semibold",
              index === 0 ? "border-primary-600 text-primary-700 ring-1 ring-primary-600" : "border-slate-200 text-slate-600"
            )}
          >
            {method}
          </span>
        ))}
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-teal-700">
        <CheckCircle2 className="h-3.5 w-3.5" /> Payment records update invoice balances
      </p>
    </div>
  );
}

function InvoicingPreview() {
  const rows = [
    ["Block 4, Lot 12", "₱3,500", "Paid", "teal"],
    ["Block 2, Lot 7", "₱3,500", "Pending", "amber"],
    ["Block 6, Lot 3", "₱3,500", "Overdue", "red"],
  ];
  return (
    <div className={cn(panel, "px-4 py-1")}>
      <ul className="divide-y divide-slate-200">
        {rows.map(([unit, amount, status, tone]) => (
          <li key={unit} className="flex items-center gap-3 py-2.5 text-xs">
            <span className="min-w-0 flex-1 truncate font-medium text-slate-900">{unit}</span>
            <span className="tabular-nums text-slate-600">{amount}</span>
            <span className="flex w-16 justify-end"><Pill tone={tone}>{status}</Pill></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ResidentsPreview() {
  const rows = [
    ["AR", "Block 4, Lot 12", "₱3,500 / mo"],
    ["MC", "Block 2, Lot 7", "₱3,500 / mo"],
    ["JD", "Block 6, Lot 3", "₱2,800 / mo"],
  ];
  return (
    <div className={cn(panel, "px-4 py-1")}>
      <ul className="divide-y divide-slate-200">
        {rows.map(([initials, unit, dues]) => (
          <li key={unit} className="flex items-center gap-3 py-2 text-xs">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-100 text-[10px] font-bold text-primary-800">
              {initials}
            </span>
            <span className="min-w-0 flex-1 truncate font-medium text-slate-900">{unit}</span>
            <span className="tabular-nums text-slate-600">{dues}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* Drawn pattern that reads as a QR code; deliberately not scannable. */
function FauxQr() {
  const size = 21;
  const inFinder = (x, y) => (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
  const cells = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (!inFinder(x, y) && (x * 7 + y * 11 + x * y) % 5 < 2) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />);
    }
  }
  return (
    <svg viewBox="0 0 21 21" className="h-28 w-28 fill-slate-900" shapeRendering="crispEdges">
      {cells}
      {[[0, 0], [14, 0], [0, 14]].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <path d={`M${x} ${y}h7v7h-7z M${x + 1} ${y + 1}v5h5v-5z`} fillRule="evenodd" />
          <rect x={x + 2} y={y + 2} width="3" height="3" />
        </g>
      ))}
    </svg>
  );
}

function QrPreview() {
  return (
    <div className={cn(panel, "flex flex-col items-center p-4")}>
      <div className="rounded-lg border border-slate-200 bg-white p-2.5">
        <FauxQr />
      </div>
      <p className="mt-3 text-xs font-medium text-slate-600">Scan to check in at the gate</p>
    </div>
  );
}

function KioskPreview() {
  const rows = [
    ["Guest", "Block 4, Lot 12", "09:41", "Valid"],
    ["Delivery", "Block 2, Lot 7", "09:28", "Valid"],
    ["Service", "Block 6, Lot 3", "09:05", "Expired"],
  ];
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-white">Recent entries</span>
        <span className="flex items-center gap-1.5 font-semibold text-teal-300">
          <span className="h-1.5 w-1.5 rounded-full bg-teal-400" /> Live
        </span>
      </div>
      <ul className="mt-2 divide-y divide-white/10">
        {rows.map(([purpose, unit, time, status]) => (
          <li key={unit} className="flex items-center gap-3 py-2.5 text-xs">
            <span className="w-14 shrink-0 font-medium text-white">{purpose}</span>
            <span className="min-w-0 flex-1 truncate text-slate-300">{unit}</span>
            <span className="hidden tabular-nums text-slate-400 sm:inline">{time}</span>
            <span className={cn("w-14 text-right font-semibold", status === "Valid" ? "text-teal-300" : "text-red-300")}>{status}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Features() {
  return (
    <section id="features" className="scroll-mt-16 bg-white py-[4.5rem] lg:py-24">
      <div className={container}>
        <SectionHeading
          eyebrow="Features"
          title="Everyday HOA work, in one place"
          description="From the first invoice to the last visitor pass of the night — HOA-Connect ties the whole community together."
        />

        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-6 lg:gap-5">
          <Tile
            icon={BarChart3}
            title="Financial dashboard"
            desc="See collections, outstanding balances, and trends at a glance. Make data-driven decisions for your HOA."
            className="md:col-span-2 lg:col-span-4"
          >
            <AnalyticsPreview />
          </Tile>
          <Tile
            icon={CreditCard}
            title="Payment tracking"
            desc="Record collections and reconcile invoice balances automatically. Online checkout is a demonstration only."
            className="lg:col-span-2"
          >
            <PaymentsPreview />
          </Tile>
          <Tile
            icon={Receipt}
            title="Automated invoicing"
            desc="Generate monthly dues invoices from your resident roster, with per-unit dues and due dates."
            className="lg:col-span-3"
          >
            <InvoicingPreview />
          </Tile>
          <Tile
            icon={Users}
            title="Residents & portal"
            desc="Keep unit and dues records in one roster. Each homeowner gets their own login to view balances, review payments, and access community announcements."
            className="lg:col-span-3"
          >
            <ResidentsPreview />
          </Tile>
          <Tile
            icon={QrCode}
            title="Visitor passes with QR"
            desc="Display a community gate QR. Visitors scan it to submit their details to the digital logbook."
            className="lg:col-span-2"
          >
            <QrPreview />
          </Tile>
          <Tile
            icon={Shield}
            title="Guardhouse kiosk"
            desc="A dedicated guard interface for visitor check-ins, real-time entry logs, and visitor history."
            dark
            className="md:col-span-2 lg:col-span-4"
          >
            <KioskPreview />
          </Tile>
        </div>
        <p className="mt-4 text-center text-xs text-slate-500">Previews use sample data.</p>
      </div>
    </section>
  );
}
