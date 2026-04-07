import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard, FileText, Users, CreditCard,
  Building2, LogOut, ChevronRight,
} from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { cn } from "../../lib/utils";

const NAV = [
  { label: "Dashboard",  icon: LayoutDashboard, to: "/admin" },
  { label: "Invoices",   icon: FileText,         to: "/admin/invoices" },
  { label: "Residents",  icon: Users,            to: "/admin/residents" },
  { label: "Payments",   icon: CreditCard,       to: "/admin/payments" },
];

export function Sidebar() {
  const { pathname } = useLocation();
  const { profile, logout } = useAuthStore();

  return (
    <aside className="hidden lg:flex flex-col w-72 shrink-0 h-screen sticky top-0 bg-[#ffffff]/90 backdrop-blur-2xl overflow-hidden shadow-[10px_0_40px_rgba(30,58,138,0.06)] rounded-r-3xl border-r border-blue-50/50 z-50"
           style={{ background: "linear-gradient(180deg, rgba(30,58,138,0.96) 0%, rgba(29,78,216,0.96) 100%)" }}>

      {/* Logo */}
      <div className="px-8 pt-8 pb-8 flex items-center gap-4">
        <div className="h-10 w-10 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center border border-white/20 shadow-inner">
          <Building2 className="h-5 w-5 text-white" />
        </div>
        <div>
          <p className="text-lg font-extrabold text-white leading-none tracking-tight">HOA-Connect</p>
          <p className="text-[10px] text-blue-300 mt-1 uppercase tracking-widest font-semibold">Admin Panel</p>
        </div>
      </div>

      {/* Nav links */}
      <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
        <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-blue-300/50 px-4 mb-4">Operations</p>
        {NAV.map(({ label, icon: Icon, to }) => {
          const active = pathname === to;
          return (
            <Link key={to} to={to}
              className={cn(
                "flex items-center gap-4 px-4 py-3.5 rounded-2xl text-sm font-bold transition-all duration-300 group",
                active
                  ? "bg-white text-blue-800 shadow-md shadow-white/10 scale-[1.02]"
                  : "text-blue-100 hover:bg-white/10 hover:text-white"
              )}>
              <Icon className={cn("h-5 w-5 shrink-0 transition-transform group-hover:scale-110", active ? "text-blue-600" : "text-blue-300 group-hover:text-white")} />
              <span className="flex-1 tracking-wide">{label}</span>
              {active && <ChevronRight className="h-4 w-4 text-blue-300" />}
            </Link>
          );
        })}
      </nav>

      {/* User card at bottom */}
      <div className="p-4 m-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-full bg-blue-500/30 flex items-center justify-center text-sm font-bold text-white shrink-0 border border-white/10">
            {profile?.full_name?.[0]?.toUpperCase() ?? "A"}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-white truncate">{profile?.full_name ?? "Admin"}</p>
            <p className="text-[10px] text-blue-300 uppercase tracking-widest">{profile?.role ?? "admin"}</p>
          </div>
        </div>
        <button onClick={logout}
          className="flex w-full items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold text-blue-200 hover:text-white hover:bg-white/10 transition-all duration-200 bg-white/5">
          <LogOut className="h-4 w-4" />
          <span>Secure Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
