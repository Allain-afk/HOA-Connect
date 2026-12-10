import { createElement } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, QrCode, Receipt } from "lucide-react";
import { cn } from "../../lib/utils";
import { Brand } from "./Brand";
import { focusRing } from "./styles";

/**
 * Split-screen shell for the authentication pages: the form on the left and,
 * from `lg` up, a brand panel on the right.
 */
export function AuthLayout({ title, description, back, footer, children }) {
  return (
    <div className="public-ui grid min-h-dvh grid-cols-1 bg-white lg:grid-cols-2">
      <div className="flex min-w-0 flex-col">
        <header className="flex items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Link to="/" className={cn("rounded-lg", focusRing)} aria-label="HOA-Connect home">
            <Brand />
          </Link>
          {back && (
            <Link
              to={back.to}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-slate-600 hover:text-slate-900",
                focusRing
              )}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden />
              {back.label}
            </Link>
          )}
        </header>

        <main className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8">
          <div className="w-full max-w-sm animate-fade-in">
            <h1 className="text-[28px] font-bold leading-tight text-slate-900">{title}</h1>
            {description && <p className="mt-2 text-sm leading-relaxed text-slate-500">{description}</p>}
            <div className="mt-8">{children}</div>
          </div>
        </main>

        {footer && <footer>{footer}</footer>}
      </div>

      <BrandPanel />
    </div>
  );
}

const PANEL_ROWS = [
  { icon: Receipt, title: "Invoice issued", meta: "Block 4, Lot 12", value: "₱3,500" },
  { icon: CheckCircle2, title: "Payment posted", meta: "Balance reconciled", value: "Paid" },
  { icon: QrCode, title: "Visitor checked in", meta: "Gate QR · Guest", value: "Valid" },
];

function BrandPanel() {
  return (
    <aside className="relative hidden overflow-hidden bg-slate-900 lg:flex lg:items-center lg:justify-center lg:p-12">
      <div className="bg-grid-dark absolute inset-0" aria-hidden />
      <div className="relative w-full max-w-md">
        <p className="text-balance font-display text-3xl font-bold leading-tight tracking-tight text-white">
          From billing to the gate, in one place.
        </p>
        <p className="mt-4 leading-relaxed text-slate-300">
          Dues, payments, resident records, and visitor passes for your homeowners association.
        </p>

        <figure className="mt-10">
          <ul className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.04]">
            {PANEL_ROWS.map(({ icon, title, meta, value }) => (
              <li key={title} className="flex items-center gap-3.5 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-600/20 text-teal-300">
                  {createElement(icon, { className: "h-4 w-4", "aria-hidden": true })}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-white">{title}</span>
                  <span className="block text-xs text-slate-400">{meta}</span>
                </span>
                <span className="text-sm font-semibold tabular-nums text-white">{value}</span>
              </li>
            ))}
          </ul>
          <figcaption className="mt-3 text-xs text-slate-400">Illustration with sample data.</figcaption>
        </figure>
      </div>
    </aside>
  );
}
