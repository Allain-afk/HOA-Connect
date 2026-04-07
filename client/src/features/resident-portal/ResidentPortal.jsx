import { useQuery } from "@tanstack/react-query";
import { Building2, LogOut, CreditCard, Clock, CheckCircle2, AlertCircle, ChevronRight, Handshake, Wrench, CalendarDays, Receipt } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";
import { formatPHP, formatDate } from "../../lib/formatters";

function useResidentPortalData() {
  const { profile } = useAuthStore();

  const resident = useQuery({
    queryKey: ["portal-resident", profile?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("residents")
        .select("*")
        .eq("user_id", profile.id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!profile?.id,
  });

  const invoices = useQuery({
    queryKey: ["portal-invoices", resident.data?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("invoices")
        .select("*, payments(amount_paid, paid_at, payment_method)")
        .eq("resident_id", resident.data.id)
        .order("period_year", { ascending: false })
        .order("period_month", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!resident.data?.id,
  });

  return { resident, invoices };
}

const STATUS_ICON = {
  paid:    <CheckCircle2 className="h-5 w-5 text-emerald-500" />,
  pending: <Clock className="h-5 w-5 text-amber-500" />,
  overdue: <AlertCircle className="h-5 w-5 text-red-500" />,
  partial: <Clock className="h-5 w-5 text-orange-500" />,
};

const STATUS_STYLE = {
  paid: "bg-emerald-50 text-emerald-600 border border-emerald-100",
  pending: "bg-amber-50 text-amber-600 border border-amber-100",
  overdue: "bg-red-50 text-red-600 border border-red-100",
  partial: "bg-orange-50 text-orange-600 border border-orange-100",
};

export default function ResidentPortal() {
  const { logout, profile } = useAuthStore();
  const { resident, invoices } = useResidentPortalData();
  const r = resident.data;
  const invList = invoices.data ?? [];

  const outstanding = invList
    .filter((i) => ["pending", "overdue", "partial"].includes(i.status))
    .reduce((sum, i) => sum + (i.total_due ?? 0), 0);

  const nextInvoice = invList.find((i) => i.status === "pending" || i.status === "overdue");
  const paidThisYear = invList
    .filter((i) => i.status === "paid" && i.period_year === new Date().getFullYear())
    .reduce((s, i) => s + (i.total_due ?? 0), 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      
      {/* ── Top Header Bar ── */}
      <header className="sticky top-0 w-full z-50 bg-white/80 backdrop-blur-xl shadow-[0_12px_40px_rgba(37,99,235,0.04)] border-b border-blue-50">
        <div className="flex justify-between items-center px-6 lg:px-12 h-16 w-full max-w-7xl mx-auto">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600 shadow-sm border border-blue-200/50">
              <Building2 className="h-4 w-4" />
            </div>
            <div>
              <span className="text-lg font-bold text-slate-900 tracking-tight leading-none block">HOA-Connect</span>
              <span className="text-[10px] text-slate-500 font-medium uppercase tracking-widest">{r?.unit_number ? `Unit ${r.unit_number}` : 'Resident'}</span>
            </div>
          </div>
          
          <button onClick={logout} className="flex items-center gap-2 hover:bg-slate-100 px-3 py-1.5 rounded-full transition-colors text-slate-500 hover:text-slate-900">
            <LogOut className="h-4 w-4" />
            <span className="text-sm font-semibold hidden md:inline">Sign out</span>
          </button>
        </div>
      </header>

      <main className="pt-8 pb-32 px-4 lg:px-6 max-w-7xl mx-auto animate-in fade-in duration-500">
        
        {/* ── Hero Section: The "Atrium" Balance Card ── */}
        <section className="mb-12">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
            
            {/* Main Hero Card */}
            <div className="xl:col-span-8 bg-white rounded-[2rem] p-8 md:p-10 shadow-[0_20px_60px_rgba(37,99,235,0.06)] relative overflow-hidden flex flex-col justify-between border border-blue-50/50">
              {/* Subtle blurred accent circle */}
              <div className="absolute top-0 right-0 w-72 h-72 bg-blue-100/40 rounded-full -mr-20 -mt-20 blur-3xl pointer-events-none"></div>
              
              <div className="relative z-10 mb-8">
                {outstanding === 0 ? (
                  <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-50 text-emerald-600 font-bold text-xs mb-6 border border-emerald-100 shadow-sm">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Account in Good Standing
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-orange-50 text-orange-600 font-bold text-xs mb-6 border border-orange-100 shadow-sm">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Action Required
                  </span>
                )}
                
                <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight mb-3 text-slate-900">
                  {outstanding === 0 ? "You're all set!" : "Balance Due"}
                </h1>
                <p className="text-slate-500 text-base max-w-md">
                  Welcome back, {r?.owner_name?.split(' ')[0] ?? profile?.full_name?.split(' ')[0]}. 
                  {outstanding === 0 
                    ? " Your account is fully up to date. Thank you for being a part of our community."
                    : " You have outstanding invoices that require your attention."}
                </p>
              </div>

              <div className="mt-auto flex flex-col sm:flex-row sm:items-end gap-6 relative z-10">
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1">Current Balance</span>
                  <span className={`text-5xl md:text-6xl font-extrabold tracking-tighter ${outstanding > 0 ? "text-red-500" : "text-blue-600"}`}>
                    {formatPHP(outstanding)}
                  </span>
                </div>
                
                {nextInvoice && (
                  <>
                    <div className="hidden sm:block h-12 w-px bg-slate-200 mx-4"></div>
                    <div className="flex flex-col bg-slate-50 px-4 py-3 rounded-2xl border border-slate-100 shadow-sm">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Next Due</span>
                      <span className="text-sm font-bold text-slate-700">{formatDate(nextInvoice.due_date)}</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Quick Actions Bento */}
            <div className="xl:col-span-4 flex flex-col md:flex-row xl:flex-col gap-4">
              <button disabled className="group flex-1 bg-gradient-to-br from-blue-600 to-blue-800 rounded-[2rem] p-7 text-white flex flex-col justify-between shadow-[0_12px_30px_rgba(37,99,235,0.3)] transition-all duration-300 relative overflow-hidden text-left disabled:opacity-90">
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none"></div>
                <CreditCard className="h-8 w-8 mb-6 group-hover:scale-110 group-hover:rotate-6 transition-transform relative z-10" />
                <div className="relative z-10">
                  <h3 className="text-xl font-bold mb-1">Pay Online</h3>
                  <p className="text-blue-100 text-xs font-medium">Coming Soon in next update</p>
                </div>
              </button>
              
              <button className="group flex-1 bg-white hover:bg-slate-50 border border-slate-100 rounded-[2rem] p-7 flex flex-col justify-between shadow-sm hover:shadow-md transition-all duration-300 text-left">
                <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center mb-6 group-hover:-translate-y-1 transition-transform">
                  <Wrench className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900 mb-1">Maintenance</h3>
                  <p className="text-slate-500 text-xs font-medium">Request facility repairs</p>
                </div>
              </button>
            </div>

          </div>
        </section>

        {/* ── Main Content Area: Asymmetric Layout ── */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 lg:gap-12">
          
          {/* Left Column: Recent Activity / Invoices */}
          <section className="xl:col-span-7 xl:col-start-1">
            <div className="flex justify-between items-end mb-6">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">Billing History</h2>
                <p className="text-slate-500 text-sm mt-1">Stay updated with your latest statements.</p>
              </div>
            </div>

            <div className="bg-white rounded-[2rem] shadow-[0_12px_40px_rgba(37,99,235,0.03)] border border-blue-50/50 p-2 md:p-4">
              {invoices.isLoading ? (
                <div className="p-8 text-center text-slate-400 animate-pulse font-medium">Loading history...</div>
              ) : invList.length === 0 ? (
                <div className="p-12 text-center flex flex-col items-center">
                  <Receipt className="h-10 w-10 text-slate-200 mb-3" />
                  <p className="text-slate-500 font-medium">No invoices generated yet.</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {invList.map((inv) => (
                    <div key={inv.id} className="group p-4 lg:p-5 rounded-2xl hover:bg-slate-50 transition-colors flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
                      
                      {/* Icon */}
                      <div className="shrink-0">
                        <div className="w-12 h-12 rounded-full bg-white shadow-sm flex items-center justify-center border border-slate-100 group-hover:scale-105 transition-transform">
                          {STATUS_ICON[inv.status] ?? <Receipt className="h-5 w-5 text-slate-400" />}
                        </div>
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-slate-900 text-base">{inv.period_label}</h4>
                        <p className="text-xs text-slate-500 font-medium mt-0.5">ID: #{inv.id.substring(0,8).toUpperCase()}</p>
                        
                        {inv.payments?.length > 0 && (
                          <p className="text-[11px] font-bold text-emerald-600 mt-2 bg-emerald-50 inline-block px-2 py-0.5 rounded-md">
                            Paid on {formatDate(inv.payments[inv.payments.length - 1].paid_at)}
                          </p>
                        )}
                        {inv.penalty_amount > 0 && (
                          <p className="text-[11px] font-bold text-red-500 mt-2 bg-red-50 inline-block px-2 py-0.5 rounded-md">
                            +{formatPHP(inv.penalty_amount)} late penalty
                          </p>
                        )}
                      </div>

                      {/* Value and Status */}
                      <div className="text-left sm:text-right flex sm:flex-col items-center sm:items-end justify-between sm:justify-start mt-2 sm:mt-0 w-full sm:w-auto border-t sm:border-0 border-slate-100 pt-3 sm:pt-0">
                        <div>
                          <span className="block font-extrabold text-slate-900 text-lg sm:text-base">{formatPHP(inv.total_due)}</span>
                          <span className="text-[11px] font-medium text-slate-400 block sm:mt-0.5">Due {formatDate(inv.due_date)}</span>
                        </div>
                        <span className={`inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider mt-2 ${STATUS_STYLE[inv.status] || "bg-slate-100 text-slate-600"}`}>
                          {inv.status}
                        </span>
                      </div>
                      
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Right Column: Mini Stats / Information */}
          <section className="xl:col-span-5 space-y-6">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 mb-2">Snapshot</h2>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-blue-50/50 p-6 rounded-[2rem] border border-blue-100">
                <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center mb-4">
                  <Building2 className="h-5 w-5" />
                </div>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Monthly Dues</p>
                <p className="text-xl font-extrabold text-blue-700">{formatPHP(r?.monthly_dues)}</p>
              </div>
              
              <div className="bg-emerald-50/50 p-6 rounded-[2rem] border border-emerald-100">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-4">
                  <Handshake className="h-5 w-5" />
                </div>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Paid This Year</p>
                <p className="text-xl font-extrabold text-emerald-700">{formatPHP(paidThisYear)}</p>
              </div>
            </div>

            {/* Support Card */}
            <div className="bg-white rounded-[2rem] p-6 sm:p-8 border border-slate-100 shadow-sm mt-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-14 h-14 rounded-full bg-slate-50 flex items-center justify-center shadow-inner border border-slate-100">
                  <CalendarDays className="h-6 w-6 text-slate-400" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-lg">Community Events</h4>
                  <p className="text-xs font-medium text-slate-500">Board meetings & gatherings</p>
                </div>
              </div>
              <button disabled className="w-full bg-slate-50 text-slate-400 py-3.5 rounded-xl font-bold text-sm border border-slate-100 transition-colors">
                Coming Soon
              </button>
            </div>
          </section>

        </div>
      </main>

    </div>
  );
}
