import { Bell, Search, Building2 } from "lucide-react";
import { useAuthStore } from "../../store/authStore";

export function Topbar({ title }) {
  const { profile } = useAuthStore();
  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl shadow-[0_12px_30px_rgba(37,99,235,0.04)] flex items-center justify-between px-6 lg:px-8 h-20 transition-all">
      <div className="flex items-center gap-4">
        {/* Mobile brand */}
        <div className="lg:hidden flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-blue-100 flex items-center justify-center border border-blue-200">
            <Building2 className="h-5 w-5 text-blue-600" />
          </div>
          <span className="font-extrabold text-lg text-slate-900 tracking-tight">HOA-Connect</span>
        </div>
        {title && (
          <span className="hidden lg:block text-2xl font-extrabold text-slate-900 tracking-tight">{title}</span>
        )}
      </div>
      
      <div className="flex items-center gap-4">
        <div className="hidden md:flex items-center bg-slate-50 border border-slate-100 rounded-full px-4 py-2 transition-colors focus-within:bg-white focus-within:border-blue-200 focus-within:shadow-[0_4px_12px_rgba(37,99,235,0.05)]">
          <Search className="h-4 w-4 text-slate-400 mr-2" />
          <input 
            type="text" 
            placeholder="Search residents, invoices..." 
            className="bg-transparent border-none text-sm w-48 focus:outline-none text-slate-700 placeholder:text-slate-400"
          />
        </div>
        
        <button className="h-10 w-10 rounded-full flex items-center justify-center text-slate-400 bg-slate-50 hover:bg-blue-50 border border-transparent hover:border-blue-100 hover:text-blue-600 transition-all active:scale-95">
          <Bell className="h-5 w-5" />
        </button>
        
        <div className="h-10 w-10 rounded-full bg-gradient-to-r from-blue-600 to-blue-800 shadow-md flex items-center justify-center text-sm font-bold text-white border-2 border-white cursor-pointer hover:scale-105 transition-transform">
          {profile?.full_name?.[0]?.toUpperCase() ?? "A"}
        </div>
      </div>
    </header>
  );
}
