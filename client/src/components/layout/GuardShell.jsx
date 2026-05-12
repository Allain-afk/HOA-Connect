import { createElement } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Link, useLocation } from "react-router-dom";
import { Building2, ClipboardList, LogOut, ShieldCheck } from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { cn } from "../../lib/utils";

const GUARD_NAV_ITEMS = [
  { label: "Monitor",      icon: ShieldCheck,   to: "/guardhouse" },
  { label: "Visitor Logs", icon: ClipboardList, to: "/guardhouse/logs" },
];

// Visual twin of AppShell + Topbar but without the admin sidebar, since
// guards have a small, focused workspace. Same color palette and
// typography as the admin app.
export function GuardShell({ title, subtitle, actions, children }) {
  const { profile, logout } = useAuthStore();
  const { pathname } = useLocation();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/88 backdrop-blur-xl shadow-[0_10px_40px_rgba(15,23,42,0.04)]">
        <div className="px-4 py-4 lg:px-8">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-blue-200/70 bg-gradient-to-br from-blue-100 to-white shadow-sm">
                <Building2 className="h-5 w-5 text-blue-700" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                  Guardhouse
                </p>
                <h1 className="truncate text-2xl font-extrabold tracking-tight text-slate-950">
                  {title}
                </h1>
                {subtitle && (
                  <p className="mt-1 max-w-2xl text-sm text-slate-500">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3 xl:items-end">
              <div className="flex items-center gap-2 self-end">
                <span className="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700 sm:inline-flex">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                  </span>
                  Live
                </span>

                <DropdownMenu.Root>
                  <DropdownMenu.Trigger asChild>
                    <button className="flex items-center gap-3 rounded-full border border-slate-200 bg-white py-1.5 pl-1.5 pr-3 shadow-sm transition-colors hover:border-blue-200 hover:bg-blue-50">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-r from-blue-600 to-blue-800 text-sm font-bold text-white">
                        {profile?.full_name?.[0]?.toUpperCase() ?? "G"}
                      </div>
                      <div className="hidden text-left sm:block">
                        <p className="max-w-32 truncate text-sm font-semibold text-slate-900">
                          {profile?.full_name ?? "Guard"}
                        </p>
                        <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">
                          {profile?.role ?? "guard"}
                        </p>
                      </div>
                    </button>
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.Content
                      sideOffset={12}
                      align="end"
                      className="z-50 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_80px_rgba(15,23,42,0.12)]"
                    >
                      <div className="border-b border-slate-100 px-5 py-4">
                        <p className="text-sm font-semibold text-slate-900">
                          {profile?.full_name ?? "Guard"}
                        </p>
                        <p className="mt-1 text-xs uppercase tracking-[0.2em] text-slate-400">
                          {profile?.role ?? "guard"}
                        </p>
                      </div>
                      <div className="p-2">
                        <DropdownMenu.Item asChild>
                          <button
                            onClick={logout}
                            className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left outline-none transition-colors hover:bg-red-50 focus:bg-red-50"
                          >
                            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                              <LogOut className="h-4 w-4" />
                            </div>
                            <span className="text-sm font-medium text-red-600">Sign out</span>
                          </button>
                        </DropdownMenu.Item>
                      </div>
                    </DropdownMenu.Content>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>
              </div>

              {actions && (
                <div className="flex flex-wrap justify-end gap-2">{actions}</div>
              )}
            </div>
          </div>

          <nav className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
            {GUARD_NAV_ITEMS.map(({ label, icon, to }) => {
              const active = to === "/guardhouse" ? pathname === "/guardhouse" : pathname.startsWith(to);
              return (
                <Link
                  key={to}
                  to={to}
                  className={cn(
                    "group inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-all",
                    active
                      ? "border-blue-200 bg-blue-50 text-blue-700 shadow-sm"
                      : "border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                  )}
                >
                  {createElement(icon, { className: "h-4 w-4" })}
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="flex-1 p-4 lg:p-6 animate-fade-in">{children}</main>
    </div>
  );
}
