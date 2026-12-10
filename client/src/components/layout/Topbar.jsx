import { createElement, useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Bell, Building2, ChevronRight, LogOut, Search } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { cn } from "../../lib/utils";
import { useDashboardSummary } from "../../features/dashboard/useDashboard";
import { focusRing, menuContent, menuItem } from "../ui/tokens";
import { useSignOut } from "../ui/useSignOut";
import { ADMIN_COMMANDS } from "./adminNavigation";

function formatAlertCount(count) {
  if (!count) return null;
  return count > 9 ? "9+" : String(count);
}

function QuickJump() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const normalizedQuery = query.trim().toLowerCase();
  const matches = ADMIN_COMMANDS.filter((command) => {
    if (!normalizedQuery) return true;
    const haystack = `${command.label} ${command.description} ${command.keywords}`.toLowerCase();
    return haystack.includes(normalizedQuery);
  }).slice(0, 6);
  const expanded = open && matches.length > 0;

  const select = (command) => {
    navigate(command.to);
    setQuery("");
    setOpen(false);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const command = matches[activeIndex] ?? matches[0];
    if (command) select(command);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape") setOpen(false);
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && matches.length) {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setOpen(true);
      setActiveIndex((index) => (index + step + matches.length) % matches.length);
    }
  };

  return (
    <form onSubmit={handleSubmit} role="search" className="relative hidden md:block">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
      <input
        type="text"
        role="combobox"
        aria-label="Jump to a page"
        aria-expanded={expanded}
        aria-controls="quick-jump-list"
        aria-activedescendant={expanded ? `quick-jump-${activeIndex}` : undefined}
        autoComplete="off"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setActiveIndex(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        onKeyDown={handleKeyDown}
        placeholder="Jump to…"
        className="h-8 w-56 rounded-md border border-slate-200 bg-slate-50 pl-8 pr-3 text-[13px] text-slate-900 transition-colors placeholder:text-slate-500 hover:border-slate-300 focus:border-primary-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-600/25 xl:w-72"
      />

      <div
        id="quick-jump-list"
        role="listbox"
        aria-label="Pages"
        className={cn("absolute right-0 top-[calc(100%+0.375rem)] w-80", menuContent, !expanded && "hidden")}
      >
        {matches.map((command, index) => (
          <div
            key={`${command.label}-${command.to}`}
            id={`quick-jump-${index}`}
            role="option"
            aria-selected={index === activeIndex}
            onMouseDown={(event) => event.preventDefault()}
            onMouseEnter={() => setActiveIndex(index)}
            onClick={() => select(command)}
            className={cn("flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2", index === activeIndex && "bg-slate-100")}
          >
            {createElement(command.icon, { className: "h-4 w-4 shrink-0 text-slate-500", "aria-hidden": true })}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium text-slate-900">{command.label}</span>
              <span className="block truncate text-xs text-slate-600">{command.description}</span>
            </span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          </div>
        ))}
      </div>
    </form>
  );
}

function WorkQueue() {
  const summary = useDashboardSummary();
  const pendingCount = Number(summary.data?.pending_count ?? 0);
  const overdueCount = Number(summary.data?.overdue_count ?? 0);
  const badge = formatAlertCount(pendingCount + overdueCount);

  const items = [
    { to: "/admin/invoices?status=overdue", label: "Overdue invoices", hint: "Follow up on late accounts.", value: overdueCount, tone: "text-red-700" },
    { to: "/admin/invoices?status=pending", label: "Pending invoices", hint: "Dues that still need collection.", value: pendingCount, tone: "text-amber-700" },
    { to: "/admin", label: "Collection rate", hint: "Paid performance for active invoices.", value: `${summary.data?.collection_rate ?? 0}%`, tone: "text-slate-900" },
  ];

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        className={cn("relative flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 data-[state=open]:bg-slate-100", focusRing)}
        aria-label={badge ? `Work queue, ${pendingCount + overdueCount} items` : "Work queue"}
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {badge && (
          <span className="absolute -right-1 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white" aria-hidden="true">
            {badge}
          </span>
        )}
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content sideOffset={8} align="end" collisionPadding={12} className={cn("w-72", menuContent)}>
          <DropdownMenu.Label className="px-2.5 py-2 text-xs font-medium text-slate-500">Work queue</DropdownMenu.Label>
          {summary.error ? (
            <p className="px-2.5 pb-2 text-[13px] text-red-700">Could not load the work queue.</p>
          ) : (
            items.map((item) => (
              <DropdownMenu.Item key={item.label} asChild>
                <Link to={item.to} className={menuItem}>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-medium text-slate-900">{item.label}</span>
                    <span className="block text-xs text-slate-600">{item.hint}</span>
                  </span>
                  <span className={cn("text-sm font-semibold tabular-nums", item.tone)}>{summary.isLoading ? "…" : item.value}</span>
                </Link>
              </DropdownMenu.Item>
            ))
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function UserMenu() {
  const { profile } = useAuthStore();
  const signOut = useSignOut();

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        className={cn("flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white hover:bg-slate-700", focusRing)}
        aria-label="Account menu"
      >
        {profile?.full_name?.[0]?.toUpperCase() ?? "A"}
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content sideOffset={8} align="end" collisionPadding={12} className={cn("w-56", menuContent)}>
          <DropdownMenu.Label className="px-2.5 py-2">
            <span className="block truncate text-[13px] font-semibold text-slate-900">{profile?.full_name ?? "Admin"}</span>
            <span className="block text-xs font-normal capitalize text-slate-500">{profile?.role ?? "admin"}</span>
          </DropdownMenu.Label>
          <DropdownMenu.Separator className="my-1 h-px bg-slate-200" />
          <DropdownMenu.Item onSelect={signOut} className={menuItem}>
            <LogOut className="h-4 w-4 text-slate-500" aria-hidden="true" />
            Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function Topbar({ title }) {
  return (
    <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-2 text-[13px]">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-900 lg:hidden">
          <Building2 className="h-4 w-4 text-white" aria-hidden="true" />
        </span>
        <span className="hidden text-slate-500 sm:inline">Admin</span>
        <span className="hidden text-slate-400 sm:inline" aria-hidden="true">/</span>
        <span className="truncate font-medium text-slate-900">{title}</span>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <QuickJump />
        <WorkQueue />
        <UserMenu />
      </div>
    </header>
  );
}
