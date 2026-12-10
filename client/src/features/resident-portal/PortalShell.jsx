import { createElement } from "react";
import { Building2, Home, Megaphone, Receipt, Wrench } from "lucide-react";
import { Link } from "react-router-dom";
import { AccountMenu } from "../../components/ui/AccountMenu";
import { focusRing, focusRingDark } from "../../components/ui/tokens";
import { useAppTheme } from "../../components/ui/useAppTheme";
import { cn } from "../../lib/utils";

const TABS = [
  { id: "home", label: "Home", icon: Home },
  { id: "billing", label: "Billing", icon: Receipt },
  { id: "requests", label: "Requests", icon: Wrench },
  { id: "community", label: "Community", icon: Megaphone },
];

const href = (id) => (id === "home" ? "/portal" : `/portal?view=${id}`);

// Navy header with tabs from md up; a thumb-reach tab bar on phones.
export function PortalShell({ view, unit, badges = {}, children }) {
  useAppTheme();

  const badge = (id) =>
    badges[id] > 0 ? (
      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary-600 px-1 text-[11px] font-semibold tabular-nums text-white">
        {badges[id]}
        <span className="sr-only"> new</span>
      </span>
    ) : null;

  return (
    <div className="min-h-dvh">
      <a
        href="#resident-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:shadow-elevated"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-30 bg-slate-900 text-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4 sm:px-6">
          <Link to="/portal" className={cn("flex min-w-0 items-center gap-2.5 rounded-md", focusRingDark)}>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary-600">
              <Building2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="truncate font-display text-[15px] font-bold tracking-tight">HOA-Connect</span>
          </Link>
          {unit && <span className="whitespace-nowrap rounded border border-white/20 px-2 py-0.5 text-xs font-medium text-slate-200">Unit {unit}</span>}

          <nav aria-label="Resident" className="ml-auto hidden items-center gap-1 md:flex">
            {TABS.map((tab) => (
              <Link
                key={tab.id}
                to={href(tab.id)}
                aria-current={view === tab.id ? "page" : undefined}
                className={cn(
                  "flex h-10 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors",
                  focusRingDark,
                  view === tab.id ? "bg-white/10 text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"
                )}
              >
                {tab.label}
                {badge(tab.id)}
              </Link>
            ))}
          </nav>
          <div className="ml-auto md:ml-2">
            <AccountMenu detail={unit ? `Unit ${unit}` : "Resident"} />
          </div>
        </div>
      </header>

      <main id="resident-main" tabIndex={-1} className="mx-auto w-full max-w-5xl px-4 pb-28 pt-5 focus:outline-none sm:px-6 md:pb-12 md:pt-8">
        {children}
      </main>

      <nav aria-label="Resident tabs" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {TABS.map((tab) => (
          <Link
            key={tab.id}
            to={href(tab.id)}
            aria-current={view === tab.id ? "page" : undefined}
            className={cn(
              "relative flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium",
              focusRing,
              "focus-visible:ring-inset focus-visible:ring-offset-0",
              view === tab.id ? "text-primary-700" : "text-slate-600"
            )}
          >
            {view === tab.id && <span className="absolute inset-x-6 top-0 h-0.5 rounded-b bg-primary-600" aria-hidden="true" />}
            {createElement(tab.icon, { className: "h-5 w-5", "aria-hidden": true })}
            {tab.label}
            <span className="absolute left-[calc(50%+6px)] top-1.5">{badge(tab.id)}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function PageHeading({ title, description, action }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
      </div>
      {action}
    </div>
  );
}
