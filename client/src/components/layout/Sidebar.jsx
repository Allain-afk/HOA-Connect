import { createElement, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Building2, LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { cn } from "../../lib/utils";
import { focusRingDark } from "../ui/tokens";
import { useSignOut } from "../ui/useSignOut";
import { ADMIN_NAV_ITEMS, isAdminNavActive } from "./adminNavigation";

const SECTIONS = [
  { label: "Manage", paths: ["/admin", "/admin/invoices", "/admin/residents", "/admin/payments"] },
  { label: "Community", paths: ["/admin/maintenance", "/admin/events"] },
  { label: "Security", paths: ["/admin/visitor-logs", "/admin/guards"] },
];

const COLLAPSE_KEY = "hoa-sidebar-collapsed";

export function Sidebar() {
  // Every page mounts its own shell, so the choice is kept outside component state.
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === "1");
  const { pathname } = useLocation();
  const profile = useAuthStore((state) => state.profile);
  const signOut = useSignOut();
  const toggle = () => {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? "0" : "1");
    setCollapsed(!collapsed);
  };

  return (
    <aside aria-label="Sidebar" className={cn("sticky top-0 hidden h-dvh shrink-0 flex-col bg-slate-900 transition-[width] duration-200 lg:flex", collapsed ? "w-[76px]" : "w-60")}>
      <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-white/10 px-4">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary-600">
          <Building2 className="h-4 w-4 text-white" aria-hidden="true" />
        </span>
        <span className={cn(collapsed && "hidden", "font-display text-[15px] font-bold tracking-tight text-white")}>HOA-Connect</span>
        <span className={cn(collapsed && "hidden", "ml-auto rounded border border-white/15 px-1.5 py-0.5 text-[11px] font-medium text-slate-300")}>Admin</span>
      </div>

      <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 py-4">
        {SECTIONS.map((section) => (
          <div key={section.label} className="mb-5 last:mb-0">
            <p className={cn("mb-1.5 px-2.5 text-xs font-medium text-slate-400",collapsed && "sr-only")}>{section.label}</p>
            <ul className="space-y-0.5">
              {section.paths.map((path) => {
                const item = ADMIN_NAV_ITEMS.find((entry) => entry.to === path);
                const active = isAdminNavActive(pathname, path);
                return (
                  <li key={path}>
                    <Link
                      title={collapsed ? item.label : undefined}
                      to={path}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex h-10 items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium transition-colors",
                        focusRingDark,
                        active ? "bg-primary-600 text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"
                      )}
                    >
                      {active && <span className="absolute -left-3 top-1.5 h-6 w-0.5 rounded-r bg-primary-500" aria-hidden="true" />}
                      {createElement(item.icon, {
                        className: cn("h-4 w-4 shrink-0", active ? "text-white" : "text-slate-400 group-hover:text-slate-200"),
                        "aria-hidden": true,
                      })}
                      <span className={cn("whitespace-nowrap", collapsed && "sr-only")}>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <button type="button" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed} onClick={toggle} className={cn("mx-3 mb-3 flex h-10 items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium text-slate-300 hover:bg-white/10 hover:text-white", focusRingDark)}>
        {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <><PanelLeftClose className="h-4 w-4" /><span>Collapse sidebar</span></>}
      </button>
      <div className={cn("flex items-center gap-2.5 border-t border-white/10 p-3", collapsed && "flex-col")}>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold text-white" aria-hidden="true">
          {profile?.full_name?.[0]?.toUpperCase() ?? "A"}
        </span>
        <div className={cn("min-w-0 flex-1", collapsed && "hidden")}>
          <p className="truncate text-[13px] font-medium text-white">{profile?.full_name ?? "Admin"}</p>
          <p className="truncate text-xs capitalize text-slate-400">{profile?.role ?? "admin"}</p>
        </div>
        <button
          type="button"
          onClick={signOut}
          className={cn("rounded-md p-2 text-slate-400 transition-colors hover:bg-white/10 hover:text-white", focusRingDark)}
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
