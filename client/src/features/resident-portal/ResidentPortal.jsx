import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  Handshake,
  Loader2,
  LogOut,
  Receipt,
  Wrench,
} from "lucide-react";
import { Button } from "../../components/ui/Button";
import { FormField, Input, Textarea } from "../../components/ui/Form";
import { Modal } from "../../components/ui/Modal";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";
import { formatPHP, formatDate } from "../../lib/formatters";
import { useResidentPortalRealtime } from "../realtime/useHoaRealtime";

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

function useCreateMaintenanceRequest() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload) => {
      const { data, error } = await supabase
        .from("maintenance_requests")
        .insert(payload)
        .select("id")
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["portal-maintenance"] });
    },
  });
}

function formatDateTime(value) {
  if (!value) return "TBA";

  return new Intl.DateTimeFormat("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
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
  const createMaintenanceRequest = useCreateMaintenanceRequest();

  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [isMaintenanceModalOpen, setIsMaintenanceModalOpen] = useState(false);
  const [isEventsModalOpen, setIsEventsModalOpen] = useState(false);
  const [maintenanceForm, setMaintenanceForm] = useState({
    title: "",
    details: "",
    preferredSchedule: "",
  });
  const [maintenanceError, setMaintenanceError] = useState("");
  const [maintenanceSuccess, setMaintenanceSuccess] = useState("");

  const events = useQuery({
    queryKey: ["portal-events", resident.data?.hoa_id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("community_events")
        .select("id, title, description, location, event_start, event_end, status")
        .eq("hoa_id", resident.data.hoa_id)
        .eq("status", "active")
        .order("event_start", { ascending: true })
        .limit(20);

      if (error) throw error;
      return data ?? [];
    },
    enabled: !!resident.data?.hoa_id && isEventsModalOpen,
  });

  useResidentPortalRealtime(profile?.id, resident.data?.id);

  if (resident.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="rounded-3xl border border-slate-200 bg-white px-6 py-5 text-sm font-medium text-slate-600 shadow-sm">
          Loading resident portal...
        </div>
      </div>
    );
  }

  if (resident.error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-[2rem] border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h1 className="mt-5 text-xl font-bold text-slate-900">Resident access not linked</h1>
          <p className="mt-2 text-sm text-slate-600">
            Your login exists, but it is not connected to a resident unit yet. Contact your HOA admin to finish the account setup.
          </p>
          <button
            type="button"
            onClick={logout}
            className="mt-6 inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </div>
    );
  }

  const r = resident.data;
  const invList = invoices.data ?? [];

  const outstanding = invList
    .filter((i) => ["pending", "overdue", "partial"].includes(i.status))
    .reduce((sum, i) => sum + (i.total_due ?? 0), 0);

  const nextInvoice = invList.find((i) => i.status === "pending" || i.status === "overdue");
  const paidThisYear = invList
    .filter((i) => i.status === "paid" && i.period_year === new Date().getFullYear())
    .reduce((s, i) => s + (i.total_due ?? 0), 0);

  const openInvoices = invList.filter((invoice) => ["pending", "overdue", "partial"].includes(invoice.status));
  const payableInvoice = openInvoices.find((invoice) => !!invoice.payment_url) ?? openInvoices[0] ?? null;

  const upcomingEvents = events.data ?? [];

  const handlePayOnline = () => {
    if (!payableInvoice?.payment_url) return;
    window.open(payableInvoice.payment_url, "_blank", "noopener,noreferrer");
  };

  const handleOpenMaintenance = () => {
    setMaintenanceError("");
    setMaintenanceSuccess("");
    setIsMaintenanceModalOpen(true);
  };

  const handleMaintenanceSubmit = async (event) => {
    event.preventDefault();
    setMaintenanceError("");
    setMaintenanceSuccess("");

    const title = maintenanceForm.title.trim();
    const details = maintenanceForm.details.trim();
    const preferredSchedule = maintenanceForm.preferredSchedule.trim();

    if (!title || !details) {
      setMaintenanceError("Please provide both a request title and details.");
      return;
    }

    try {
      await createMaintenanceRequest.mutateAsync({
        hoa_id: r.hoa_id,
        resident_id: r.id,
        title,
        details,
        preferred_schedule: preferredSchedule || null,
      });

      setMaintenanceSuccess("Maintenance request submitted. HOA admins can now review it.");
      setMaintenanceForm({ title: "", details: "", preferredSchedule: "" });
    } catch (submitError) {
      setMaintenanceError(submitError.message ?? "Could not submit maintenance request.");
    }
  };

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
          
          <button
            onClick={logout}
            className="flex items-center gap-2 rounded-full px-3 py-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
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
              <button
                type="button"
                onClick={() => setIsPayModalOpen(true)}
                className="group relative flex-1 overflow-hidden rounded-[2rem] bg-gradient-to-br from-blue-600 to-blue-800 p-7 text-left text-white shadow-[0_12px_30px_rgba(37,99,235,0.3)] transition-all duration-300 hover:shadow-[0_18px_36px_rgba(37,99,235,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 active:scale-[0.99]"
              >
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none"></div>
                <CreditCard className="h-8 w-8 mb-6 group-hover:scale-110 group-hover:rotate-6 transition-transform relative z-10" />
                <div className="relative z-10">
                  <h3 className="text-xl font-bold mb-1">Pay Online</h3>
                  <p className="text-blue-100 text-xs font-medium">
                    {payableInvoice
                      ? payableInvoice.payment_url
                        ? "Open your secure payment link"
                        : "View invoice payment instructions"
                      : "Review your latest billing summary"}
                  </p>
                </div>
              </button>
              
              <button
                type="button"
                onClick={handleOpenMaintenance}
                className="group flex-1 rounded-[2rem] border border-slate-100 bg-white p-7 text-left shadow-sm transition-all duration-300 hover:bg-slate-50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 active:scale-[0.99]"
              >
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
              <Button
                type="button"
                variant="outline"
                className="h-11 w-full rounded-xl font-bold"
                onClick={() => setIsEventsModalOpen(true)}
              >
                View Upcoming Events
              </Button>
            </div>
          </section>

        </div>
      </main>

      <Modal open={isPayModalOpen} onClose={() => setIsPayModalOpen(false)} title="Pay Online" size="sm">
        <div className="space-y-4">
          {payableInvoice ? (
            <>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Invoice</p>
                <p className="mt-1 text-sm font-bold text-slate-900">{payableInvoice.period_label}</p>
                <p className="mt-0.5 text-xs text-slate-500">Due {formatDate(payableInvoice.due_date)}</p>
                <p className="mt-2 text-xl font-extrabold text-blue-700">{formatPHP(payableInvoice.total_due)}</p>
              </div>

              {payableInvoice.payment_url ? (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">
                  A payment link is available for this invoice. Tap the button below to continue securely.
                </div>
              ) : (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
                  Online payment link is not yet configured for this invoice. Please contact your HOA admin for available payment options.
                </div>
              )}
            </>
          ) : (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">
              You currently have no open invoices. Your account is up to date.
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setIsPayModalOpen(false)}>
              Close
            </Button>
            <Button
              type="button"
              className="flex-1"
              onClick={handlePayOnline}
              disabled={!payableInvoice?.payment_url}
            >
              <ExternalLink className="h-4 w-4" />
              Open Link
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={isMaintenanceModalOpen}
        onClose={() => setIsMaintenanceModalOpen(false)}
        title="Request Maintenance"
        size="md"
      >
        <form onSubmit={handleMaintenanceSubmit} className="space-y-4">
          <FormField label="Request title">
            <Input
              value={maintenanceForm.title}
              onChange={(event) => setMaintenanceForm({ ...maintenanceForm, title: event.target.value })}
              placeholder="Example: Water leak in kitchen sink"
              maxLength={120}
              required
            />
          </FormField>

          <FormField label="Details">
            <Textarea
              value={maintenanceForm.details}
              onChange={(event) => setMaintenanceForm({ ...maintenanceForm, details: event.target.value })}
              placeholder="Share the issue details, including urgency and exact location."
              rows={5}
              maxLength={1000}
              required
            />
          </FormField>

          <FormField label="Preferred schedule (optional)">
            <Input
              value={maintenanceForm.preferredSchedule}
              onChange={(event) =>
                setMaintenanceForm({ ...maintenanceForm, preferredSchedule: event.target.value })
              }
              placeholder="Example: Weekdays after 5:00 PM"
              maxLength={160}
            />
          </FormField>

          {maintenanceError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
              {maintenanceError}
            </div>
          )}

          {maintenanceSuccess && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">
              {maintenanceSuccess}
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setIsMaintenanceModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" className="flex-1" disabled={createMaintenanceRequest.isPending}>
              {createMaintenanceRequest.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wrench className="h-4 w-4" />
              )}
              {createMaintenanceRequest.isPending ? "Submitting..." : "Submit Request"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={isEventsModalOpen} onClose={() => setIsEventsModalOpen(false)} title="Community Events" size="md">
        <div className="space-y-3">
          {events.isLoading ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-4 text-sm text-slate-600">
              Loading upcoming events...
            </div>
          ) : events.error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-4 text-sm text-red-700">
              {events.error.message ?? "Could not load community events."}
            </div>
          ) : upcomingEvents.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-4 text-sm text-slate-600">
              No upcoming community events are posted yet.
            </div>
          ) : (
            upcomingEvents.map((eventItem) => (
              <div key={eventItem.id} className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
                <p className="text-sm font-bold text-slate-900">{eventItem.title}</p>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  {formatDateTime(eventItem.event_start)}
                  {eventItem.event_end ? ` - ${formatDateTime(eventItem.event_end)}` : ""}
                </p>
                {eventItem.location && (
                  <p className="mt-1 text-xs font-medium text-blue-700">Location: {eventItem.location}</p>
                )}
                {eventItem.description && (
                  <p className="mt-2 text-sm text-slate-600">{eventItem.description}</p>
                )}
              </div>
            ))
          )}

          <Button type="button" variant="outline" className="mt-2 w-full" onClick={() => setIsEventsModalOpen(false)}>
            Close
          </Button>
        </div>
      </Modal>

    </div>
  );
}
