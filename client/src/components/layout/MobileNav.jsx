import { createElement } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { MoreHorizontal } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "../../lib/utils";
import { ADMIN_NAV_ITEMS, isAdminNavActive } from "./adminNavigation";

// Bottom-bar UX caps at ~5 tabs. The four highest-traffic admin destinations
// stay pinned; the rest move into an overflow popup so labels stop truncating.
const PRIMARY_PATHS = ["/admin", "/admin/invoices", "/admin/residents", "/admin/payments"];

export function MobileNav() {
  const { pathname } = useLocation();

  const primaryItems = PRIMARY_PATHS
    .map((path) => ADMIN_NAV_ITEMS.find((item) => item.to === path))
    .filter(Boolean);
  const overflowItems = ADMIN_NAV_ITEMS.filter((item) => !PRIMARY_PATHS.includes(item.to));
  const overflowActive = overflowItems.some((item) => isAdminNavActive(pathname, item.to));

  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-50 border-t border-border bg-white/95 backdrop-blur-md">
      <div className="flex">
        {primaryItems.map(({ label, shortLabel, icon, to }) => {
          const active = isAdminNavActive(pathname, to);
          return (
            <Link
              key={to}
              to={to}
              className="flex min-w-0 flex-1 flex-col items-center gap-1 px-1 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] transition-colors"
            >
              <div
                className={cn(
                  "flex h-6 w-6 items-center justify-center rounded-lg transition-all",
                  active ? "bg-primary-100" : "bg-transparent"
                )}
              >
                {createElement(icon, {
                  className: cn(
                    "h-4 w-4 transition-colors",
                    active ? "text-primary-600" : "text-muted-foreground"
                  ),
                })}
              </div>
              <span
                className={cn(
                  "block w-full truncate text-center text-[11px] font-semibold leading-tight transition-colors",
                  active ? "text-primary-600" : "text-muted-foreground"
                )}
              >
                {shortLabel ?? label}
              </span>
            </Link>
          );
        })}

        {overflowItems.length > 0 && (
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                className="flex min-w-0 flex-1 flex-col items-center gap-1 px-1 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] transition-colors"
              >
                <div
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-lg transition-all",
                    overflowActive ? "bg-primary-100" : "bg-transparent"
                  )}
                >
                  <MoreHorizontal
                    className={cn(
                      "h-4 w-4 transition-colors",
                      overflowActive ? "text-primary-600" : "text-muted-foreground"
                    )}
                  />
                </div>
                <span
                  className={cn(
                    "block w-full truncate text-center text-[11px] font-semibold leading-tight transition-colors",
                    overflowActive ? "text-primary-600" : "text-muted-foreground"
                  )}
                >
                  More
                </span>
              </button>
            </DropdownMenu.Trigger>

            <DropdownMenu.Portal>
              <DropdownMenu.Content
                side="top"
                sideOffset={8}
                align="end"
                collisionPadding={12}
                className="z-50 w-64 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-3xl border border-slate-200 bg-white p-2 shadow-[0_24px_80px_rgba(15,23,42,0.18)]"
              >
                <div className="px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                  More
                </div>
                <div className="space-y-1">
                  {overflowItems.map(({ label, icon, description, to }) => {
                    const active = isAdminNavActive(pathname, to);
                    return (
                      <DropdownMenu.Item key={to} asChild>
                        <Link
                          to={to}
                          className={cn(
                            "flex items-center gap-3 rounded-2xl px-3 py-2.5 outline-none transition-colors",
                            active ? "bg-blue-50" : "hover:bg-slate-50 focus:bg-slate-50"
                          )}
                        >
                          <div
                            className={cn(
                              "flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl",
                              active ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-600"
                            )}
                          >
                            {createElement(icon, { className: "h-4 w-4" })}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p
                              className={cn(
                                "truncate text-sm font-semibold",
                                active ? "text-blue-700" : "text-slate-900"
                              )}
                            >
                              {label}
                            </p>
                            {description && (
                              <p className="truncate text-[11px] text-slate-500">
                                {description}
                              </p>
                            )}
                          </div>
                        </Link>
                      </DropdownMenu.Item>
                    );
                  })}
                </div>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        )}
      </div>
    </nav>
  );
}
