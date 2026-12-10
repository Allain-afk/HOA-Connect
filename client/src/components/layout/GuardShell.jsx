import { createElement } from "react";
import { ClipboardList, QrCode, ShieldCheck } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useNow } from "../../features/guardhouse/useNow";
import { cn } from "../../lib/utils";
import { AccountMenu } from "../ui/AccountMenu";
import { focusRingDark } from "../ui/tokens";
import { useAppTheme } from "../ui/useAppTheme";

const NAV = [
  { label: "Gate", icon: QrCode, to: "/guardhouse" },
  { label: "Visitor log", icon: ClipboardList, to: "/guardhouse/logs" },
];

// Ticks on its own so the page below does not re-render every second.
function Clock() {
  const now = useNow(1000);
  return (
    <p className="text-right leading-tight">
      <span className="block font-display text-lg font-bold tabular-nums">
        {now.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" })}
      </span>
      <span className="block text-xs text-slate-300">{now.toLocaleDateString("en-PH", { weekday: "short", month: "short", day: "numeric" })}</span>
    </p>
  );
}

export function GuardShell({ title, live, children }) {
  useAppTheme();
  const { pathname } = useLocation();

  return (
    <div className="min-h-dvh">
      <a
        href="#guard-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[90] focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-slate-900"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-x-4 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary-600">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="leading-tight">
              <span className="block font-display text-[15px] font-bold">Guardhouse</span>
              <span className="flex items-center gap-1.5 text-xs text-slate-300">
                <span className={cn("h-2 w-2 rounded-full", live ? "bg-teal-400" : "bg-amber-400")} aria-hidden="true" />
                {live ? "Live" : "Reconnecting…"}
              </span>
            </p>
          </div>

          <nav aria-label="Guardhouse" className="order-last mt-2.5 grid w-full grid-cols-2 gap-2 md:order-none md:ml-4 md:mt-0 md:flex md:w-auto">
            {NAV.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-12 items-center justify-center gap-2 rounded-md px-5 text-base font-semibold transition-colors",
                    focusRingDark,
                    active ? "bg-white text-slate-900" : "bg-white/10 text-white hover:bg-white/15"
                  )}
                >
                  {createElement(item.icon, { className: "h-5 w-5", "aria-hidden": true })}
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <Clock />
            <AccountMenu detail="Guard" />
          </div>
        </div>
      </header>

      <main id="guard-main" tabIndex={-1} className="mx-auto w-full max-w-[1500px] p-3 focus:outline-none sm:p-5">
        <h1 className="sr-only">{title}</h1>
        {children}
      </main>
    </div>
  );
}
