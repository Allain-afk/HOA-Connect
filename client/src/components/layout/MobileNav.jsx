import { createElement } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { MoreHorizontal } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "../../lib/utils";
import { focusRing, menuContent, menuItem } from "../ui/tokens";
import { ADMIN_NAV_ITEMS, isAdminNavActive } from "./adminNavigation";

// Bottom-bar UX caps at ~5 tabs. The four highest-traffic admin destinations
// stay pinned; the rest move into an overflow popup so labels stop truncating.
const PRIMARY_PATHS = ["/admin", "/admin/invoices", "/admin/residents", "/admin/payments"];

const tabClass = (active) =>
  cn(
    "relative flex min-w-0 flex-1 flex-col items-center gap-1 px-1 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-2 text-[11px] font-medium",
    focusRing,
    "focus-visible:ring-inset focus-visible:ring-offset-0",
    active ? "text-primary-700" : "text-slate-600"
  );

const marker = <span className="absolute inset-x-4 top-0 h-0.5 rounded-b bg-primary-600" aria-hidden="true" />;

export function MobileNav() {
  const { pathname } = useLocation();

  const primaryItems = PRIMARY_PATHS
    .map((path) => ADMIN_NAV_ITEMS.find((item) => item.to === path))
    .filter(Boolean);
  const overflowItems = ADMIN_NAV_ITEMS.filter((item) => !PRIMARY_PATHS.includes(item.to));
  const overflowActive = overflowItems.some((item) => isAdminNavActive(pathname, item.to));

  return (
    <nav aria-label="Admin" className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white lg:hidden">
      <div className="flex">
        {primaryItems.map(({ label, shortLabel, icon, to }) => {
          const active = isAdminNavActive(pathname, to);
          return (
            <Link key={to} to={to} aria-current={active ? "page" : undefined} className={tabClass(active)}>
              {active && marker}
              {createElement(icon, { className: "h-5 w-5", "aria-hidden": true })}
              <span className="block w-full truncate text-center">{shortLabel ?? label}</span>
            </Link>
          );
        })}

        {overflowItems.length > 0 && (
          <DropdownMenu.Root modal={false}>
            <DropdownMenu.Trigger className={tabClass(overflowActive)}>
              {overflowActive && marker}
              <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
              <span>More</span>
            </DropdownMenu.Trigger>

            <DropdownMenu.Portal>
              <DropdownMenu.Content side="top" sideOffset={8} align="end" collisionPadding={12} className={cn("w-64", menuContent)}>
                {overflowItems.map(({ label, icon, to }) => {
                  const active = isAdminNavActive(pathname, to);
                  return (
                    <DropdownMenu.Item key={to} asChild>
                      <Link to={to} aria-current={active ? "page" : undefined} className={cn(menuItem, "py-2.5", active && "bg-primary-50 font-medium text-primary-700")}>
                        {createElement(icon, { className: "h-4 w-4 shrink-0", "aria-hidden": true })}
                        <span className="truncate">{label}</span>
                      </Link>
                    </DropdownMenu.Item>
                  );
                })}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        )}
      </div>
    </nav>
  );
}
