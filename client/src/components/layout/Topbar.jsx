import { createElement, useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  Bell,
  Building2,
  ChevronRight,
  LogOut,
  Search,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { cn } from "../../lib/utils";
import { useDashboardSummary } from "../../features/dashboard/useDashboard";
import {
  ADMIN_COMMANDS,
  ADMIN_NAV_ITEMS,
  isAdminNavActive,
} from "./adminNavigation";

function formatAlertCount(count) {
  if (!count) return null;
  return count > 9 ? "9+" : String(count);
}

export function Topbar({ title, subtitle, actions }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { profile, logout } = useAuthStore();
  const summary = useDashboardSummary();
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  const normalizedQuery = query.trim().toLowerCase();
  const matchingCommands = ADMIN_COMMANDS.filter((command) => {
    if (!normalizedQuery) return true;
    const haystack = `${command.label} ${command.description} ${command.keywords}`.toLowerCase();
    return haystack.includes(normalizedQuery);
  }).slice(0, 6);

  const pendingCount = Number(summary.data?.pending_count ?? 0);
  const overdueCount = Number(summary.data?.overdue_count ?? 0);
  const alertCount = pendingCount + overdueCount;

  const handleCommandSelect = (command) => {
    navigate(command.to);
    setQuery("");
    setSearchOpen(false);
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    if (matchingCommands[0]) handleCommandSelect(matchingCommands[0]);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/88 backdrop-blur-xl shadow-[0_10px_40px_rgba(15,23,42,0.04)]">
      <div className="px-4 py-4 lg:px-8">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-3 lg:hidden">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-blue-200 bg-blue-100/70">
                  <Building2 className="h-5 w-5 text-blue-700" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-base font-extrabold tracking-tight text-slate-900">
                    HOA-Connect
                  </p>
                  <p className="text-[11px] uppercase tracking-[0.24em] text-slate-400">
                    Admin Workspace
                  </p>
                </div>
              </div>

              <div className="hidden lg:block">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-blue-200/70 bg-gradient-to-br from-blue-100 to-white shadow-sm">
                    <Building2 className="h-5 w-5 text-blue-700" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                      Admin Workspace
                    </p>
                    <h1 className="truncate text-2xl font-extrabold tracking-tight text-slate-950">
                      {title}
                    </h1>
                    {subtitle && (
                      <p className="mt-1 max-w-2xl text-sm text-slate-500">
                        {subtitle}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-3 lg:hidden">
                <h1 className="text-xl font-extrabold tracking-tight text-slate-950">
                  {title}
                </h1>
                {subtitle && (
                  <p className="mt-1 text-sm text-slate-500">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3 xl:items-end">
              <div className="flex items-center gap-2 self-end">
                <form
                  onSubmit={handleSearchSubmit}
                  className="relative hidden md:block"
                >
                  <div className="flex items-center rounded-full border border-slate-200 bg-slate-50 px-4 py-2 shadow-sm transition-all focus-within:border-blue-300 focus-within:bg-white focus-within:shadow-[0_6px_18px_rgba(37,99,235,0.08)]">
                    <Search className="mr-2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      onFocus={() => setSearchOpen(true)}
                      onBlur={() => window.setTimeout(() => setSearchOpen(false), 120)}
                      placeholder="Jump to invoices, payments, residents..."
                      className="w-64 border-none bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                    />
                  </div>

                  {searchOpen && matchingCommands.length > 0 && (
                    <div className="absolute right-0 top-[calc(100%+0.75rem)] z-50 w-80 overflow-hidden rounded-3xl border border-slate-200 bg-white p-2 shadow-[0_24px_80px_rgba(15,23,42,0.12)]">
                      <div className="px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                        Quick Jump
                      </div>
                      <div className="space-y-1">
                        {matchingCommands.map((command) => {
                          return (
                            <button
                              key={`${command.label}-${command.to}`}
                              type="button"
                              onMouseDown={(event) => event.preventDefault()}
                              onClick={() => handleCommandSelect(command)}
                              className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition-colors hover:bg-slate-50"
                            >
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                                {createElement(command.icon, { className: "h-4 w-4" })}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold text-slate-900">
                                  {command.label}
                                </p>
                                <p className="truncate text-xs text-slate-500">
                                  {command.description}
                                </p>
                              </div>
                              <ChevronRight className="h-4 w-4 text-slate-300" />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </form>

                <DropdownMenu.Root>
                  <DropdownMenu.Trigger asChild>
                    <button className="relative flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700">
                      <Bell className="h-5 w-5" />
                      {formatAlertCount(alertCount) && (
                        <span className="absolute -right-1 -top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                          {formatAlertCount(alertCount)}
                        </span>
                      )}
                    </button>
                  </DropdownMenu.Trigger>

                  <DropdownMenu.Portal>
                    <DropdownMenu.Content
                      sideOffset={12}
                      align="end"
                      className="z-50 w-80 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_80px_rgba(15,23,42,0.12)]"
                    >
                      <div className="border-b border-slate-100 px-5 py-4">
                        <p className="text-sm font-semibold text-slate-900">
                          Work Queue
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Outstanding billing items and collection health.
                        </p>
                      </div>

                      <div className="p-2">
                        <DropdownMenu.Item asChild>
                          <Link
                            to="/admin/invoices?status=overdue"
                            className="flex items-center justify-between rounded-2xl px-4 py-3 outline-none transition-colors hover:bg-red-50 focus:bg-red-50"
                          >
                            <div>
                              <p className="text-sm font-semibold text-slate-900">
                                Overdue invoices
                              </p>
                              <p className="text-xs text-slate-500">
                                Follow up on late accounts.
                              </p>
                            </div>
                            <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-600">
                              {overdueCount}
                            </span>
                          </Link>
                        </DropdownMenu.Item>

                        <DropdownMenu.Item asChild>
                          <Link
                            to="/admin/invoices?status=pending"
                            className="flex items-center justify-between rounded-2xl px-4 py-3 outline-none transition-colors hover:bg-amber-50 focus:bg-amber-50"
                          >
                            <div>
                              <p className="text-sm font-semibold text-slate-900">
                                Pending invoices
                              </p>
                              <p className="text-xs text-slate-500">
                                Review dues that still need collection.
                              </p>
                            </div>
                            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                              {pendingCount}
                            </span>
                          </Link>
                        </DropdownMenu.Item>

                        <DropdownMenu.Item asChild>
                          <Link
                            to="/admin"
                            className="flex items-center justify-between rounded-2xl px-4 py-3 outline-none transition-colors hover:bg-blue-50 focus:bg-blue-50"
                          >
                            <div>
                              <p className="text-sm font-semibold text-slate-900">
                                Collection rate
                              </p>
                              <p className="text-xs text-slate-500">
                                Current paid performance for active invoices.
                              </p>
                            </div>
                            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                              {summary.data?.collection_rate ?? 0}%
                            </span>
                          </Link>
                        </DropdownMenu.Item>
                      </div>
                    </DropdownMenu.Content>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>

                <DropdownMenu.Root>
                  <DropdownMenu.Trigger asChild>
                    <button className="flex items-center gap-3 rounded-full border border-slate-200 bg-white py-1.5 pl-1.5 pr-3 shadow-sm transition-colors hover:border-blue-200 hover:bg-blue-50">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-r from-blue-600 to-blue-800 text-sm font-bold text-white">
                        {profile?.full_name?.[0]?.toUpperCase() ?? "A"}
                      </div>
                      <div className="hidden text-left sm:block">
                        <p className="max-w-32 truncate text-sm font-semibold text-slate-900">
                          {profile?.full_name ?? "Admin"}
                        </p>
                        <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">
                          {profile?.role ?? "admin"}
                        </p>
                      </div>
                    </button>
                  </DropdownMenu.Trigger>

                  <DropdownMenu.Portal>
                    <DropdownMenu.Content
                      sideOffset={12}
                      align="end"
                      className="z-50 w-72 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_80px_rgba(15,23,42,0.12)]"
                    >
                      <div className="border-b border-slate-100 px-5 py-4">
                        <p className="text-sm font-semibold text-slate-900">
                          {profile?.full_name ?? "Admin"}
                        </p>
                        <p className="mt-1 text-xs uppercase tracking-[0.2em] text-slate-400">
                          {profile?.role ?? "admin"}
                        </p>
                      </div>

                      <div className="p-2">
                        {ADMIN_NAV_ITEMS.map(({ label, icon, to }) => (
                          <DropdownMenu.Item key={to} asChild>
                            <Link
                              to={to}
                              className="flex items-center gap-3 rounded-2xl px-4 py-3 outline-none transition-colors hover:bg-slate-50 focus:bg-slate-50"
                            >
                              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
                                {createElement(icon, { className: "h-4 w-4" })}
                              </div>
                              <span className="text-sm font-medium text-slate-700">
                                {label}
                              </span>
                            </Link>
                          </DropdownMenu.Item>
                        ))}
                      </div>

                      <div className="border-t border-slate-100 p-2">
                        <DropdownMenu.Item asChild>
                          <button
                            onClick={logout}
                            className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left outline-none transition-colors hover:bg-red-50 focus:bg-red-50"
                          >
                            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                              <LogOut className="h-4 w-4" />
                            </div>
                            <span className="text-sm font-medium text-red-600">
                              Sign out
                            </span>
                          </button>
                        </DropdownMenu.Item>
                      </div>
                    </DropdownMenu.Content>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>
              </div>

              {actions && (
                <div className="flex flex-wrap justify-end gap-2">
                  {actions}
                </div>
              )}
            </div>
          </div>

          <nav className="hidden items-center gap-2 overflow-x-auto pb-1 lg:flex">
            {ADMIN_NAV_ITEMS.map(({ label, shortLabel, icon, to }) => {
              const active = isAdminNavActive(pathname, to);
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
                  <span>{shortLabel ?? label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
