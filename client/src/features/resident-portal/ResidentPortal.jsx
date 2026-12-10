import { useCallback, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  BellRing,
  Building2,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Handshake,
  Loader2,
  LogOut,
  Megaphone,
  Receipt,
  ShieldCheck,
  Wrench,
  X,
} from "lucide-react";
import { Button } from "../../components/ui/Button";
import { FormField, Input, Textarea } from "../../components/ui/Form";
import { Modal } from "../../components/ui/Modal";
import { getClosestInvoiceToCurrentPeriod } from "../../lib/invoiceSelection";
import { buildPayLink } from "../../lib/payLink";
import { invokeSupabaseFunction, supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";
import { PAYMENT_METHOD_LABELS, formatPHP, formatDate } from "../../lib/formatters";
import { useResidentPortalRealtime } from "../realtime/useHoaRealtime";
import { usePortalCommunityPosts } from "../events/useCommunityPosts";
import { KIND_EVENT, KIND_ANNOUNCEMENT, STATUS_ACTIVE } from "../events/eventPostHelpers";

const ONLINE_PAYMENT_PROVIDERS = [
  {
    id: "gcash",
    label: "GCash",
    subtitle: "Pay using your GCash wallet",
    ringClass: "ring-blue-200",
    bgClass: "bg-blue-50",
    badgeClass: "bg-blue-100 text-blue-700",
  },
  {
    id: "maya",
    label: "Maya",
    subtitle: "Pay through Maya account",
    ringClass: "ring-emerald-200",
    bgClass: "bg-emerald-50",
    badgeClass: "bg-emerald-100 text-emerald-700",
  },
  {
    id: "bpi",
    label: "BPI",
    subtitle: "Pay via BPI Online",
    ringClass: "ring-red-200",
    bgClass: "bg-red-50",
    badgeClass: "bg-red-100 text-red-700",
  },
];

const PROVIDER_LOOKUP = ONLINE_PAYMENT_PROVIDERS.reduce((map, provider) => {
  map[provider.id] = provider;
  return map;
}, {});

// Status pill styling for the resident's maintenance requests. Shared between
// the dashboard "My Requests" section and the existing maintenance modal so
// both surfaces stay visually in sync.
const MAINTENANCE_STATUS_META = {
  open:        { label: "Open",        cls: "bg-amber-100 text-amber-800 border-amber-200" },
  in_progress: { label: "In Progress", cls: "bg-blue-100 text-blue-800 border-blue-200" },
  resolved:    { label: "Resolved",    cls: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  cancelled:   { label: "Cancelled",   cls: "bg-slate-100 text-slate-600 border-slate-200" },
};

// Active = "currently relevant to the resident": open or in progress. Used to
// gate the dashboard "My Requests" preview card so it stays focused.
const ACTIVE_MAINTENANCE_STATUSES = new Set(["open", "in_progress"]);

function getMaintenanceStatusMeta(status) {
  return MAINTENANCE_STATUS_META[status] ?? {
    label: status,
    cls:   "bg-slate-100 text-slate-600 border-slate-200",
  };
}

function MockQrCode({ value, placeholder }) {
  const [dataUrl, setDataUrl] = useState(null);

  useEffect(() => {
    if (!value) return undefined;
    let cancelled = false;
    QRCode.toDataURL(value, { width: 320, margin: 1, errorCorrectionLevel: "M" })
      .then((url) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [value]);

  if (!value || !dataUrl) {
    return (
      <div className="flex h-40 w-40 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 p-3 text-center text-xs text-slate-400 sm:h-52 sm:w-52">
        {placeholder ?? "Select a provider to generate QR"}
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt="Scan to pay"
      className="h-40 w-40 rounded-xl border border-slate-200 bg-white p-2 shadow-inner sm:h-52 sm:w-52"
    />
  );
}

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
        .select("*, payments!payments_invoice_id_fkey(amount_paid, paid_at, payment_method)")
        .eq("resident_id", resident.data.id)
        .order("period_year", { ascending: false })
        .order("period_month", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!resident.data?.id,
  });

  const notifications = useQuery({
    queryKey: ["portal-notifications", resident.data?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("id, type, title, message, amount_due, due_date, created_at")
        .eq("resident_id", resident.data.id)
        .is("read_at", null)
        .order("created_at", { ascending: false })
        .limit(20);

      if (error) throw error;
      return data ?? [];
    },
    enabled: !!resident.data?.id,
  });

  return { resident, invoices, notifications };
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

function useResidentMaintenanceRequests(residentId) {
  return useQuery({
    queryKey: ["portal-maintenance", residentId],
    enabled: !!residentId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("maintenance_requests")
        .select("id, title, details, status, admin_response, admin_response_at, created_at, updated_at")
        .eq("resident_id", residentId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

function useConfirmMockPortalPayment() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ invoiceId, provider, mockReference }) =>
      invokeSupabaseFunction("resident-mock-pay-invoice", {
        invoice_id: invoiceId,
        provider,
        mock_reference: mockReference,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["portal-invoices"] });
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["payments"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

function useMarkResidentNotificationRead() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (notificationId) => {
      const { error } = await supabase
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("id", notificationId)
        .is("read_at", null);

      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["portal-notifications"] });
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

function getInvoicePaidSoFar(invoice) {
  return (invoice?.payments ?? []).reduce((sum, payment) => {
    return sum + Number(payment?.amount_paid ?? 0);
  }, 0);
}

function getInvoiceRemainingDue(invoice) {
  const totalDue = Number(invoice?.total_due ?? 0);
  const paidAmount = getInvoicePaidSoFar(invoice);

  return Math.max(totalDue - paidAmount, 0);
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
  const { resident, invoices, notifications } = useResidentPortalData();
  const createMaintenanceRequest = useCreateMaintenanceRequest();
  const myMaintenanceRequests = useResidentMaintenanceRequests(resident.data?.id);
  const confirmMockPortalPayment = useConfirmMockPortalPayment();
  const markNotificationRead = useMarkResidentNotificationRead();

  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [isMaintenanceModalOpen, setIsMaintenanceModalOpen] = useState(false);
  const [isEventsModalOpen, setIsEventsModalOpen] = useState(false);
  const [selectedProviderId, setSelectedProviderId] = useState("");
  const [mockPaymentError, setMockPaymentError] = useState("");
  const [mockPaymentReceipt, setMockPaymentReceipt] = useState(null);
  const [maintenanceForm, setMaintenanceForm] = useState({
    title: "",
    details: "",
    preferredSchedule: "",
  });
  const [maintenanceError, setMaintenanceError] = useState("");
  const [maintenanceSuccess, setMaintenanceSuccess] = useState("");
  const [dismissedNotificationIds, setDismissedNotificationIds] = useState([]);

  const events = usePortalCommunityPosts(resident.data?.hoa_id, isEventsModalOpen);

  useResidentPortalRealtime(profile?.id, resident.data?.id);

  const r = resident.data;
  const invList = invoices.data ?? [];
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const nextPeriodDate = new Date(currentYear, currentMonth, 1);
  const nextMonth = nextPeriodDate.getMonth() + 1;
  const nextYear = nextPeriodDate.getFullYear();

  const thisMonthInvoices = invList.filter(
    (invoice) =>
      Number(invoice.period_month) === currentMonth &&
      Number(invoice.period_year) === currentYear &&
      invoice.status !== "void"
  );

  const thisMonthCurrentDue = thisMonthInvoices.reduce((sum, invoice) => {
    return sum + getInvoiceRemainingDue(invoice);
  }, 0);

  const nextMonthInvoices = invList.filter(
    (invoice) =>
      Number(invoice.period_month) === nextMonth &&
      Number(invoice.period_year) === nextYear &&
      invoice.status !== "void"
  );

  const nextMonthDue = nextMonthInvoices.reduce((sum, invoice) => {
    return sum + getInvoiceRemainingDue(invoice);
  }, 0);

  const nextDueInvoice = nextMonthInvoices[0] ?? null;
  const todayStart = new Date(currentYear, now.getMonth(), now.getDate());
  const nextDueDate = nextDueInvoice?.due_date ? new Date(`${nextDueInvoice.due_date}T00:00:00`) : null;
  const daysUntilNextDue = nextDueDate
    ? Math.ceil((nextDueDate.getTime() - todayStart.getTime()) / 86400000)
    : null;
  const isNextDueWithinWeek =
    typeof daysUntilNextDue === "number" && daysUntilNextDue >= 0 && daysUntilNextDue <= 7;
  const heroDueTitle = isNextDueWithinWeek ? "Due Soon" : "This Month's Current Due";
  const heroCurrentDueLabel = isNextDueWithinWeek ? "Current Month Due" : "This Month's Current Due";
  const heroDueDescription = isNextDueWithinWeek
    ? " Your next due date is within a week. Please plan your payment early."
    : thisMonthCurrentDue === 0
      ? " You are fully paid for this billing month."
      : " Please settle your current billing month dues.";
  const nextDueMetaText = !nextDueInvoice
    ? "Next month due not generated yet"
    : isNextDueWithinWeek
      ? daysUntilNextDue === 0
        ? `Due today • ${formatPHP(nextMonthDue)}`
        : `Due in ${daysUntilNextDue} day${daysUntilNextDue === 1 ? "" : "s"} • ${formatPHP(nextMonthDue)}`
      : `Next month due ${formatPHP(nextMonthDue)}`;
  const paidThisYear = invList
    .filter((i) => i.status === "paid" && i.period_year === currentYear)
    .reduce((s, i) => s + (i.total_due ?? 0), 0);

  const openInvoices = invList.filter((invoice) => ["pending", "overdue", "partial"].includes(invoice.status));
  const payableInvoice = getClosestInvoiceToCurrentPeriod(openInvoices, now);
  const selectedProvider = selectedProviderId ? PROVIDER_LOOKUP[selectedProviderId] : null;
  const mockReference =
    payableInvoice && selectedProviderId
      ? `MOCK-${selectedProviderId.toUpperCase()}-${payableInvoice.id.slice(0, 8).toUpperCase()}`
      : "";
  const payableInvoicePaidSoFar = payableInvoice ? getInvoicePaidSoFar(payableInvoice) : 0;
  const payableInvoiceRemaining = payableInvoice ? getInvoiceRemainingDue(payableInvoice) : 0;
  const payUrl = buildPayLink(payableInvoice?.payment_token);

  // Memoize the fallback so portalPosts has a stable identity when
  // events.data is undefined — keeps downstream useMemos from re-running.
  const portalPosts = useMemo(() => events.data ?? [], [events.data]);

  const announcements = useMemo(
    // Status filter is defensive: usePortalCommunityPosts already filters
    // status='active' at the query layer.
    () =>
      portalPosts
        .filter((p) => p.kind === KIND_ANNOUNCEMENT && p.status === STATUS_ACTIVE)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
    [portalPosts]
  );

  // Recomputed on every render so the `now` cutoff is the wall-clock at
  // render time — keeps past events from leaking into the list if the modal
  // stays open across a date boundary. (`now` is already declared above for
  // invoice period calculations and is recreated each render.)
  const upcomingEvents = portalPosts
    .filter(
      (p) =>
        p.kind === KIND_EVENT &&
        p.status === STATUS_ACTIVE &&
        p.event_start &&
        new Date(p.event_start) >= now
    )
    .sort((a, b) => new Date(a.event_start) - new Date(b.event_start));

  // Active = open or in_progress. The dashboard preview card surfaces these
  // so residents can see request progress without opening the modal.
  const myMaintenanceList = useMemo(
    () => myMaintenanceRequests.data ?? [],
    [myMaintenanceRequests.data]
  );
  const activeMaintenanceRequests = useMemo(
    () => myMaintenanceList.filter((r) => ACTIVE_MAINTENANCE_STATUSES.has(r.status)),
    [myMaintenanceList]
  );

  const unreadNotifications = useMemo(() => notifications.data ?? [], [notifications.data]);
  const activeNotification = useMemo(
    () =>
      unreadNotifications.find(
        (notificationItem) => !dismissedNotificationIds.includes(notificationItem.id)
      ) ?? null,
    [dismissedNotificationIds, unreadNotifications]
  );

  const dismissNotification = useCallback(
    async (notificationId) => {
      if (!notificationId) return;

      setDismissedNotificationIds((previous) =>
        previous.includes(notificationId) ? previous : [...previous, notificationId]
      );

      try {
        await markNotificationRead.mutateAsync(notificationId);
      } catch {
        // Keep the portal responsive even if network write-back fails.
      }
    },
    [markNotificationRead]
  );

  useEffect(() => {
    if (!activeNotification) return undefined;

    const timer = window.setTimeout(() => {
      void dismissNotification(activeNotification.id);
    }, 12000);

    return () => window.clearTimeout(timer);
  }, [activeNotification, dismissNotification]);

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

  const handleOpenPayModal = () => {
    setSelectedProviderId("");
    setMockPaymentError("");
    setMockPaymentReceipt(null);
    setIsPayModalOpen(true);
  };

  const handleConfirmMockPayment = async () => {
    if (!payableInvoice || !selectedProviderId) {
      setMockPaymentError("Select a payment provider to continue.");
      return;
    }

    setMockPaymentError("");

    try {
      const response = await confirmMockPortalPayment.mutateAsync({
        invoiceId: payableInvoice.id,
        provider: selectedProviderId,
        mockReference,
      });

      setMockPaymentReceipt(response);
    } catch (error) {
      setMockPaymentError(error.message ?? "Could not confirm mock payment.");
    }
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
      <header className="sticky top-0 z-50 w-full border-b border-blue-50 bg-white/80 shadow-[0_12px_40px_rgba(37,99,235,0.04)] backdrop-blur-xl">
        <div className="mx-auto flex h-12 w-full max-w-7xl items-center justify-between px-4 sm:h-14 sm:px-6 lg:h-16 lg:px-12">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-200/50 bg-blue-100 text-blue-600 shadow-sm sm:h-9 sm:w-9 sm:rounded-xl">
              <Building2 className="h-4 w-4" />
            </div>
            <div className="min-w-0 leading-none">
              <span className="block truncate text-sm font-bold tracking-tight text-slate-900 sm:text-base lg:text-lg">HOA-Connect</span>
              <span className="text-[9px] font-medium uppercase tracking-wider text-slate-500 sm:text-[10px] sm:tracking-widest">{r?.unit_number ? `Unit ${r.unit_number}` : 'Resident'}</span>
            </div>
          </div>

          <button
            onClick={logout}
            className="flex items-center gap-2 rounded-full px-2.5 py-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 sm:px-3"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden text-sm font-semibold md:inline">Sign out</span>
          </button>
        </div>
      </header>

      {activeNotification && (
        <div className="pointer-events-none fixed right-4 top-20 z-[80] w-[min(92vw,24rem)]">
          <div className="pointer-events-auto rounded-2xl border border-blue-200/80 bg-white/95 p-4 shadow-[0_18px_45px_rgba(37,99,235,0.2)] backdrop-blur">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                <BellRing className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-600">Billing Alert</p>
                <p className="mt-1 text-sm font-bold text-slate-900">{activeNotification.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{activeNotification.message}</p>
                <p className="mt-2 text-xs font-medium text-slate-500">{formatDateTime(activeNotification.created_at)}</p>
              </div>
              <button
                type="button"
                onClick={() => dismissNotification(activeNotification.id)}
                className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 pt-4 pb-32 sm:pt-6 lg:px-6 lg:pt-8 animate-in fade-in duration-500">

        {/* ── Hero Section: The "Atrium" Balance Card ── */}
        <section className="mb-6 sm:mb-10 xl:mb-12">
          <div className="grid grid-cols-1 gap-3 items-stretch sm:gap-4 xl:grid-cols-12 xl:gap-6">

            {/* Main Hero Card */}
            <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-blue-50/50 bg-white p-5 shadow-[0_20px_60px_rgba(37,99,235,0.06)] sm:rounded-[2rem] sm:p-8 md:p-10 xl:col-span-8">
              {/* Subtle blurred accent circle */}
              <div className="pointer-events-none absolute right-0 top-0 -mr-20 -mt-20 h-72 w-72 rounded-full bg-blue-100/40 blur-3xl"></div>

              <div className="relative z-10 mb-5 sm:mb-8">
                {thisMonthCurrentDue === 0 ? (
                  <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-600 shadow-sm sm:mb-6 sm:px-4 sm:py-1.5 sm:text-xs">
                    <CheckCircle2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                    Account in Good Standing
                  </span>
                ) : (
                  <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-orange-100 bg-orange-50 px-3 py-1 text-[11px] font-bold text-orange-600 shadow-sm sm:mb-6 sm:px-4 sm:py-1.5 sm:text-xs">
                    <AlertCircle className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                    Action Required
                  </span>
                )}

                <h1 className="mb-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:mb-3 sm:text-4xl lg:text-5xl">{heroDueTitle}</h1>
                <p className="max-w-md text-sm text-slate-500 sm:text-base">
                  Welcome back, {r?.owner_name?.split(' ')[0] ?? profile?.full_name?.split(' ')[0]}.
                  {heroDueDescription}
                </p>
              </div>

              <div className="relative z-10 mt-auto flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-6">
                <div className="flex flex-col">
                  <span className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 sm:text-[11px] sm:tracking-[0.2em]">{heroCurrentDueLabel}</span>
                  <span className={`text-4xl font-extrabold tracking-tighter sm:text-5xl md:text-6xl ${thisMonthCurrentDue > 0 ? "text-red-500" : "text-blue-600"}`}>
                    {formatPHP(thisMonthCurrentDue)}
                  </span>
                </div>

                <>
                  <div className="hidden sm:mx-4 sm:block sm:h-12 sm:w-px sm:bg-slate-200"></div>
                  <div
                    className={`flex flex-col rounded-2xl border px-3 py-2.5 shadow-sm transition-colors sm:px-4 sm:py-3 ${
                      isNextDueWithinWeek
                        ? "bg-amber-50 border-amber-200"
                        : "bg-slate-50 border-slate-100"
                    }`}
                  >
                    <span
                      className={`mb-0.5 text-[10px] font-bold uppercase tracking-widest ${
                        isNextDueWithinWeek ? "text-amber-600" : "text-slate-400"
                      }`}
                    >
                      Next Due
                    </span>
                    <span className={`text-sm font-bold ${isNextDueWithinWeek ? "text-amber-800" : "text-slate-700"}`}>
                      {nextDueInvoice ? formatDate(nextDueInvoice.due_date) : "TBA"}
                    </span>
                    <span
                      className={`mt-0.5 text-[11px] sm:mt-1 ${
                        isNextDueWithinWeek
                          ? "font-semibold text-amber-700"
                          : "font-medium text-slate-400"
                      }`}
                    >
                      {nextDueMetaText}
                    </span>
                  </div>
                </>
              </div>
            </div>

            {/* Quick Actions Bento */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:col-span-4 xl:flex xl:flex-col">
              <button
                type="button"
                onClick={handleOpenPayModal}
                className="group relative flex-1 overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 to-blue-800 p-4 text-left text-white shadow-[0_12px_30px_rgba(37,99,235,0.3)] transition-all duration-300 hover:shadow-[0_18px_36px_rgba(37,99,235,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 active:scale-[0.99] sm:rounded-3xl sm:p-6 xl:rounded-[2rem] xl:p-7"
              >
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                <CreditCard className="relative z-10 mb-3 h-6 w-6 transition-transform group-hover:rotate-6 group-hover:scale-110 sm:mb-5 sm:h-8 sm:w-8 xl:mb-6" />
                <div className="relative z-10">
                  <h3 className="mb-0.5 text-base font-bold sm:mb-1 sm:text-xl">Pay Online</h3>
                  <p className="line-clamp-2 text-[11px] font-medium text-blue-100 sm:text-xs">
                    {payableInvoice ? "Choose GCash, Maya, or BPI and scan a mock QR" : "Review your latest billing summary"}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={handleOpenMaintenance}
                className="group flex-1 rounded-2xl border border-slate-100 bg-white p-4 text-left shadow-sm transition-all duration-300 hover:bg-slate-50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 active:scale-[0.99] sm:rounded-3xl sm:p-6 xl:rounded-[2rem] xl:p-7"
              >
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition-transform group-hover:-translate-y-1 sm:mb-5 sm:h-12 sm:w-12 sm:rounded-2xl xl:mb-6">
                  <Wrench className="h-4 w-4 sm:h-6 sm:w-6" />
                </div>
                <div>
                  <h3 className="mb-0.5 text-base font-bold text-slate-900 sm:mb-1 sm:text-xl">Maintenance</h3>
                  <p className="line-clamp-2 text-[11px] font-medium text-slate-500 sm:text-xs">Request facility repairs</p>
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
                  {invList.map((inv) => {
                    const invoicePaidSoFar = getInvoicePaidSoFar(inv);
                    const invoiceRemainingDue = getInvoiceRemainingDue(inv);
                    const isInvoiceSettled = invoiceRemainingDue <= 0;

                    return (
                    <div key={inv.id} className="group flex flex-col gap-3 rounded-2xl p-3 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center sm:gap-6 sm:p-4 lg:p-5">

                      {/* Icon */}
                      <div className="flex items-start justify-between gap-3 sm:block sm:shrink-0">
                        <div className="h-12 w-12 rounded-full bg-white shadow-sm flex items-center justify-center border border-slate-100 group-hover:scale-105 transition-transform">
                          {STATUS_ICON[inv.status] ?? <Receipt className="h-5 w-5 text-slate-400" />}
                        </div>
                        {/* Mobile-only inline status badge at top-right */}
                        <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider sm:hidden ${STATUS_STYLE[inv.status] || "bg-slate-100 text-slate-600"}`}>
                          {inv.status}
                        </span>
                      </div>

                      {/* Info */}
                      <div className="min-w-0 flex-1">
                        <h4 className="truncate text-base font-bold text-slate-900">{inv.period_label}</h4>
                        <p className="mt-0.5 text-xs font-medium text-slate-500">ID: #{inv.id.substring(0,8).toUpperCase()}</p>

                        {inv.payments?.length > 0 && (
                          <p className="mt-2 inline-block rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-600">
                            Paid on {formatDate(inv.payments[inv.payments.length - 1].paid_at)}
                          </p>
                        )}
                        {inv.penalty_amount > 0 && (
                          <p className="mt-2 inline-block rounded-md bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-500">
                            +{formatPHP(inv.penalty_amount)} late penalty
                          </p>
                        )}
                      </div>

                      {/* Value and Status */}
                      <div className="flex items-end justify-between border-t border-slate-100 pt-3 sm:mt-0 sm:w-auto sm:flex-col sm:items-end sm:border-0 sm:pt-0 sm:text-right">
                        <div className="min-w-0">
                          <span className={`block text-lg font-extrabold sm:text-base ${isInvoiceSettled ? "text-emerald-600" : "text-slate-900"}`}>
                            {formatPHP(invoiceRemainingDue)}
                          </span>
                          <span className="block text-[11px] font-medium text-slate-400 sm:mt-0.5">
                            {isInvoiceSettled ? "Settled" : "Remaining due"} · Due {formatDate(inv.due_date)}
                          </span>
                          <span className="block text-[10px] font-medium text-slate-400 sm:mt-0.5">
                            Total {formatPHP(inv.total_due)} · Paid {formatPHP(invoicePaidSoFar)}
                          </span>
                        </div>
                        <span className={`hidden sm:mt-2 sm:inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${STATUS_STYLE[inv.status] || "bg-slate-100 text-slate-600"}`}>
                          {inv.status}
                        </span>
                      </div>

                    </div>
                  );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Right Column: Mini Stats / Information */}
          <section className="xl:col-span-5 space-y-4 sm:space-y-6">
            <h2 className="mb-1 text-xl font-bold tracking-tight text-slate-900 sm:mb-2 sm:text-2xl">Snapshot</h2>

            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4 sm:rounded-3xl sm:p-5 lg:rounded-[2rem] lg:p-6">
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-600 sm:mb-4 sm:h-10 sm:w-10 sm:rounded-2xl">
                  <Building2 className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">Monthly Dues</p>
                <p className="text-base font-extrabold text-blue-700 sm:text-xl">{formatPHP(r?.monthly_dues)}</p>
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 sm:rounded-3xl sm:p-5 lg:rounded-[2rem] lg:p-6">
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 sm:mb-4 sm:h-10 sm:w-10 sm:rounded-2xl">
                  <Handshake className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">Paid This Year</p>
                <p className="text-base font-extrabold text-emerald-700 sm:text-xl">{formatPHP(paidThisYear)}</p>
              </div>
            </div>

            {/* ── My Maintenance Requests preview ── */}
            <div className="mt-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:mt-6 sm:rounded-3xl sm:p-6 lg:rounded-[2rem] lg:p-8">
              <div className="mb-3 flex items-center justify-between gap-3 sm:mb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-100 bg-slate-50 text-slate-500 sm:h-11 sm:w-11 sm:rounded-2xl">
                    <Wrench className="h-4 w-4 sm:h-5 sm:w-5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="truncate text-base font-bold text-slate-900 sm:text-lg">My Requests</h4>
                    <p className="text-xs font-medium text-slate-500">Live status of your repair tickets</p>
                  </div>
                </div>
                {activeMaintenanceRequests.length > 0 && (
                  <span className="shrink-0 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                    {activeMaintenanceRequests.length} active
                  </span>
                )}
              </div>

              {myMaintenanceRequests.isLoading ? (
                <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-500">
                  Loading your requests…
                </p>
              ) : activeMaintenanceRequests.length === 0 ? (
                <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-500">
                  {myMaintenanceList.length === 0
                    ? "You haven't submitted any maintenance requests yet."
                    : "No active requests right now — everything's resolved."}
                </p>
              ) : (
                <ul className="space-y-2">
                  {activeMaintenanceRequests.slice(0, 3).map((r) => {
                    const statusMeta = getMaintenanceStatusMeta(r.status);
                    return (
                      <li key={r.id} className="rounded-xl border border-slate-200 bg-white p-3">
                        <div className="flex items-start justify-between gap-2">
                          <p className="min-w-0 truncate text-sm font-semibold text-slate-900">{r.title}</p>
                          <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusMeta.cls}`}>
                            {statusMeta.label}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Submitted {formatDate(r.created_at)}
                        </p>
                        {r.admin_response && (
                          <div className="mt-2 rounded-md border border-blue-100 bg-blue-50/60 px-2.5 py-2">
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-blue-700">Admin replied</p>
                            <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-700">{r.admin_response}</p>
                          </div>
                        )}
                      </li>
                    );
                  })}
                  {activeMaintenanceRequests.length > 3 && (
                    <li className="px-1 text-[11px] font-medium text-slate-400">
                      +{activeMaintenanceRequests.length - 3} more — open "Manage" to see all
                    </li>
                  )}
                </ul>
              )}

              <Button
                type="button"
                variant="outline"
                className="mt-3 h-10 w-full rounded-xl font-bold sm:mt-4 sm:h-11"
                onClick={handleOpenMaintenance}
              >
                {myMaintenanceList.length === 0 ? "Submit a request" : "Manage requests"}
              </Button>
            </div>

            {/* Support Card */}
            <div className="mt-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:mt-6 sm:rounded-3xl sm:p-6 lg:rounded-[2rem] lg:p-8">
              <div className="mb-4 flex items-center gap-3 sm:mb-6 sm:gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-100 bg-slate-50 shadow-inner sm:h-14 sm:w-14">
                  <CalendarDays className="h-5 w-5 text-slate-400 sm:h-6 sm:w-6" />
                </div>
                <div className="min-w-0">
                  <h4 className="truncate text-base font-bold text-slate-900 sm:text-lg">Events & Announcements</h4>
                  <p className="text-xs font-medium text-slate-500">Latest community news & dates</p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                className="h-10 w-full rounded-xl font-bold sm:h-11"
                onClick={() => setIsEventsModalOpen(true)}
              >
                View Events & News
              </Button>
            </div>
          </section>

        </div>
      </main>

      <Modal open={isPayModalOpen} onClose={() => setIsPayModalOpen(false)} title="Pay Online" size="sm">
        <div className="space-y-4">
          {!payableInvoice ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">
              You currently have no open invoices. Your account is up to date.
            </div>
          ) : mockPaymentReceipt ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-emerald-900">Mock payment confirmed</p>
                    <p className="mt-1 text-sm text-emerald-800">
                      Your admin ledger is now updated through the simulated resident online payment flow.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Transaction Details</p>
                <p className="mt-2 font-semibold text-slate-900">{payableInvoice.period_label}</p>
                <p className="mt-1 text-slate-600">Amount: {formatPHP(mockPaymentReceipt.amount_paid ?? payableInvoiceRemaining)}</p>
                <p className="mt-1 text-slate-600">
                  Method: {PAYMENT_METHOD_LABELS[mockPaymentReceipt.payment_method] ?? (selectedProvider?.label ?? "Online")}
                </p>
                <p className="mt-1 text-slate-600">Reference: {mockPaymentReceipt.reference_no ?? mockReference}</p>
              </div>

              <Button type="button" className="w-full" onClick={() => setIsPayModalOpen(false)}>
                Close
              </Button>
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Invoice</p>
                <p className="mt-1 text-sm font-bold text-slate-900">{payableInvoice.period_label}</p>
                <p className="mt-0.5 text-xs text-slate-500">Due {formatDate(payableInvoice.due_date)}</p>
                <p className="mt-2 text-xl font-extrabold text-blue-700">{formatPHP(payableInvoiceRemaining)}</p>
                <p className="mt-1 text-[11px] font-medium text-slate-500">
                  Remaining due - Total {formatPHP(payableInvoice.total_due)} - Paid {formatPHP(payableInvoicePaidSoFar)}
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Registered Online Payments</p>
                <div className="grid grid-cols-1 gap-2">
                  {ONLINE_PAYMENT_PROVIDERS.map((provider) => {
                    const isSelected = selectedProviderId === provider.id;
                    return (
                      <button
                        key={provider.id}
                        type="button"
                        onClick={() => {
                          setSelectedProviderId(provider.id);
                          setMockPaymentError("");
                        }}
                        className={`rounded-xl border px-3 py-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 ${
                          isSelected
                            ? `border-blue-300 ${provider.bgClass} ring-1 ${provider.ringClass}`
                            : "border-slate-200 bg-white hover:border-blue-200 hover:bg-blue-50/40"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-bold text-slate-900">{provider.label}</p>
                            <p className="text-xs text-slate-500">{provider.subtitle}</p>
                          </div>
                          <span className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-wider ${provider.badgeClass}`}>
                            QR
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white px-3 py-3">
                <div className="flex flex-col items-center gap-3">
                  <MockQrCode value={payUrl} placeholder="Open this invoice to generate a QR" />
                  <div className="text-center">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Mock Scan Reference</p>
                    <p className="mt-1 font-mono text-xs font-bold text-slate-800">{mockReference || "Select a provider to generate QR"}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
                This is a mock payment integration for UI testing. Clicking Done Paying simulates a successful online payment and updates the admin ledger.
              </div>

              {mockPaymentError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
                  {mockPaymentError}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <Button type="button" variant="outline" className="flex-1" onClick={() => setIsPayModalOpen(false)}>
                  Close
                </Button>
                <Button
                  type="button"
                  className="flex-1"
                  onClick={handleConfirmMockPayment}
                  disabled={!selectedProviderId || confirmMockPortalPayment.isPending}
                >
                  {confirmMockPortalPayment.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                  {confirmMockPortalPayment.isPending ? "Processing..." : "Done Paying"}
                </Button>
              </div>
            </>
          )}
        </div>
      </Modal>

      <Modal
        open={isMaintenanceModalOpen}
        onClose={() => setIsMaintenanceModalOpen(false)}
        title="Request Maintenance"
        size="lg"
      >
        {myMaintenanceRequests.data && myMaintenanceRequests.data.length > 0 && (
          <div className="mb-5 pb-5 border-b border-slate-200">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2.5">
              Your requests ({myMaintenanceRequests.data.length})
            </p>
            <div className="space-y-2 max-h-[50vh] sm:max-h-64 overflow-y-auto pr-1">
              {myMaintenanceRequests.data.map((r) => {
                const statusMeta = getMaintenanceStatusMeta(r.status);
                return (
                  <div
                    key={r.id}
                    className="rounded-lg border border-slate-200 bg-white p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900 truncate">{r.title}</p>
                      <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusMeta.cls}`}>
                        {statusMeta.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Submitted {new Date(r.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                    </p>
                    {r.admin_response && (
                      <div className="mt-2 rounded-md border border-blue-100 bg-blue-50/60 p-2.5">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-blue-700">Admin response</p>
                        <p className="text-xs text-slate-700 mt-1 whitespace-pre-wrap leading-relaxed">{r.admin_response}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-3">
          {myMaintenanceRequests.data && myMaintenanceRequests.data.length > 0 ? "Submit a new request" : "Submit a request"}
        </p>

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

      <Modal open={isEventsModalOpen} onClose={() => setIsEventsModalOpen(false)} title="Events & Announcements" size="md">
        <div className="space-y-5">
          {events.isLoading ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-4 text-sm text-slate-600">
              Loading posts…
            </div>
          ) : events.error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-4 text-sm text-red-700">
              {events.error.message ?? "Could not load posts."}
            </div>
          ) : announcements.length === 0 && upcomingEvents.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-6 text-center text-sm text-slate-600">
              Nothing posted right now.
            </div>
          ) : (
            <>
              <section>
                <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-700">
                  <Megaphone className="h-3 w-3" aria-hidden="true" />
                  Announcements
                </h3>
                {announcements.length === 0 ? (
                  <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-500">
                    No announcements right now.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {announcements.map((post) => (
                      <div key={post.id} className="rounded-xl border border-amber-100 bg-amber-50/40 px-4 py-3">
                        <p className="text-sm font-bold text-slate-900">{post.title}</p>
                        <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                          posted {formatDateTime(post.created_at)}
                        </p>
                        {post.description && (
                          <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{post.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section>
                <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700">
                  <Calendar className="h-3 w-3" aria-hidden="true" />
                  Upcoming Events
                </h3>
                {upcomingEvents.length === 0 ? (
                  <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-500">
                    No upcoming events posted yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {upcomingEvents.map((post) => (
                      <div key={post.id} className="rounded-xl border border-emerald-100 bg-emerald-50/40 px-4 py-3">
                        <p className="text-sm font-bold text-slate-900">{post.title}</p>
                        <p className="mt-0.5 text-xs font-medium text-slate-500">
                          {formatDateTime(post.event_start)}
                          {post.event_end ? ` – ${formatDateTime(post.event_end)}` : ""}
                        </p>
                        {post.location && (
                          <p className="mt-1 text-xs font-medium text-blue-700">Location: {post.location}</p>
                        )}
                        {post.description && (
                          <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{post.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

          <Button type="button" variant="outline" className="mt-2 w-full" onClick={() => setIsEventsModalOpen(false)}>
            Close
          </Button>
        </div>
      </Modal>

    </div>
  );
}
