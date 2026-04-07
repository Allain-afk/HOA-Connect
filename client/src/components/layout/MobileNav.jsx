import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, FileText, Users, CreditCard } from "lucide-react";
import { cn } from "../../lib/utils";

const NAV = [
  { label: "Dashboard", icon: LayoutDashboard, to: "/admin" },
  { label: "Invoices",  icon: FileText,         to: "/admin/invoices" },
  { label: "Residents", icon: Users,            to: "/admin/residents" },
  { label: "Payments",  icon: CreditCard,        to: "/admin/payments" },
];

export function MobileNav() {
  const { pathname } = useLocation();
  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-50 border-t border-border bg-white/95 backdrop-blur-md">
      <div className="flex">
        {NAV.map(({ label, icon: Icon, to }) => {
          const active = pathname === to;
          return (
            <Link key={to} to={to} className="flex-1 flex flex-col items-center pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] gap-1 transition-colors">
              <div className={cn(
                "flex items-center justify-center h-6 w-6 rounded-lg transition-all",
                active ? "bg-primary-100" : "bg-transparent"
              )}>
                <Icon className={cn("h-4 w-4 transition-colors", active ? "text-primary-600" : "text-muted-foreground")} />
              </div>
              <span className={cn("text-[9px] font-semibold uppercase tracking-wide transition-colors", active ? "text-primary-600" : "text-muted-foreground")}>
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
