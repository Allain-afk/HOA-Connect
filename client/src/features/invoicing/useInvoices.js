import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";

const MIN_DUE_DAY = 1;
const MAX_DUE_DAY = 28;

function clampDueDay(value) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return MIN_DUE_DAY;
  return Math.min(MAX_DUE_DAY, Math.max(MIN_DUE_DAY, parsed));
}

function toDateString(year, month, day) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function isDateString(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function useInvoices(filters = {}, options = {}) {
  const { profile } = useAuthStore();

  return useQuery({
    queryKey: ["invoices", profile?.hoa_id, filters],
    queryFn: async () => {
      let query = supabase
        .from("invoices")
        .select("*, residents(unit_number, owner_name, email, phone), payments(amount_paid)")
        .eq("hoa_id", profile.hoa_id)
        .order("issued_at", { ascending: false });

      if (filters.status) query = query.eq("status", filters.status);
      if (filters.month) query = query.eq("period_month", filters.month);
      if (filters.year) query = query.eq("period_year", filters.year);
      if (filters.residentId) query = query.eq("resident_id", filters.residentId);

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: !!profile?.hoa_id && (options.enabled ?? true),
  });
}

export function useGenerateInvoices() {
  const qc = useQueryClient();
  const { profile } = useAuthStore();

  return useMutation({
    mutationFn: async ({ month, year, residentId, dueDateMode = "resident_default", customDueDate }) => {
      const normalizedMonth = Number(month);
      const normalizedYear = Number(year);

      if (!Number.isInteger(normalizedMonth) || normalizedMonth < 1 || normalizedMonth > 12) {
        throw new Error("Billing month must be between 1 and 12.");
      }

      if (!Number.isInteger(normalizedYear) || normalizedYear < 1900) {
        throw new Error("Billing year is invalid.");
      }

      const useCustomDueDate = dueDateMode === "custom";
      const normalizedCustomDueDate = useCustomDueDate ? String(customDueDate ?? "").trim() : null;

      if (useCustomDueDate && !isDateString(normalizedCustomDueDate)) {
        throw new Error("Custom due date is required when resident default due day is disabled.");
      }

      let residentQuery = supabase
        .from("residents")
        .select("id, monthly_dues, owner_name, unit_number, default_due_day")
        .eq("hoa_id", profile.hoa_id)
        .eq("status", "active");

      if (residentId) residentQuery = residentQuery.eq("id", residentId);

      const { data: residents, error: residentError } = await residentQuery;
      if (residentError) throw residentError;
      if (residentId && (!residents || residents.length === 0)) {
        throw new Error("Selected resident is not active or no longer exists.");
      }
      const residentList = residents ?? [];

      let existingQuery = supabase
        .from("invoices")
        .select("resident_id")
        .eq("hoa_id", profile.hoa_id)
        .eq("period_month", normalizedMonth)
        .eq("period_year", normalizedYear);

      if (residentId) existingQuery = existingQuery.eq("resident_id", residentId);

      const { data: existing, error: existingError } = await existingQuery;
      if (existingError) throw existingError;
      const existingIds = new Set((existing ?? []).map((entry) => entry.resident_id));
      const toCreate = residentList.filter((resident) => !existingIds.has(resident.id));
      const scopeLabel =
        residentId && residentList[0]
          ? `Unit ${residentList[0].unit_number} - ${residentList[0].owner_name}`
          : "all active residents";

      if (toCreate.length === 0) {
        return { created: 0, skipped: existingIds.size, scopeLabel };
      }

      const monthLabel = new Date(normalizedYear, normalizedMonth - 1).toLocaleString("en-PH", {
        month: "long",
      });

      const invoices = toCreate.map((resident) => ({
        hoa_id: profile.hoa_id,
        resident_id: resident.id,
        period_label: `${monthLabel} ${normalizedYear}`,
        period_month: normalizedMonth,
        period_year: normalizedYear,
        amount_due: resident.monthly_dues,
        penalty_amount: 0, // PHP 5 penalty is applied to overdue invoices later in the cycle.
        due_date: useCustomDueDate
          ? normalizedCustomDueDate
          : toDateString(normalizedYear, normalizedMonth, clampDueDay(resident.default_due_day)),
        status: "pending",
      }));

      const { error: insertError } = await supabase.from("invoices").insert(invoices);
      if (insertError) throw insertError;

      return { created: toCreate.length, skipped: existingIds.size, scopeLabel };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useVoidInvoice() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id) => {
      const { error: notificationDeleteError } = await supabase
        .from("notifications")
        .delete()
        .eq("invoice_id", id);

      if (notificationDeleteError) throw notificationDeleteError;

      const { error: paymentDeleteError } = await supabase
        .from("payments")
        .delete()
        .eq("invoice_id", id);

      if (paymentDeleteError) throw paymentDeleteError;

      const { error: invoiceDeleteError } = await supabase
        .from("invoices")
        .delete()
        .eq("id", id);

      if (invoiceDeleteError) throw invoiceDeleteError;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["payments"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["portal-notifications"] });
    },
  });
}

export function useSendNotification() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ invoiceId, residentId }) => {
      const { data: invoice, error: invoiceError } = await supabase
        .from("invoices")
        .select("id, hoa_id, resident_id, total_due, due_date, period_label, residents(owner_name, phone, email)")
        .eq("id", invoiceId)
        .single();

      if (invoiceError) throw invoiceError;
      if (!invoice || invoice.resident_id !== residentId) {
        throw new Error("Invoice is not linked to the selected resident.");
      }

      const { data: existingNotifications, error: existingError } = await supabase
        .from("notifications")
        .select("id")
        .eq("invoice_id", invoiceId)
        .eq("resident_id", residentId)
        .eq("type", "balance_due")
        .is("read_at", null)
        .limit(1);

      if (existingError) throw existingError;

      let status = "queued";

      if ((existingNotifications ?? []).length === 0) {
        const { error: notificationError } = await supabase.from("notifications").insert({
          hoa_id: invoice.hoa_id,
          resident_id: residentId,
          invoice_id: invoiceId,
          type: "balance_due",
          title: "Balance Due Reminder",
          message: `Hi ${invoice.residents?.owner_name ?? "Resident"}, your HOA dues of PHP ${invoice.total_due ?? 0} for ${invoice.period_label} are due on ${invoice.due_date}.`,
          amount_due: invoice.total_due,
          due_date: invoice.due_date,
        });

        if (notificationError) throw notificationError;
      } else {
        status = "already_unread";
      }

      const { error: notifiedError } = await supabase
        .from("invoices")
        .update({ notified_at: new Date().toISOString() })
        .eq("id", invoiceId);

      if (notifiedError) throw notifiedError;

      return {
        status,
        contact: {
          phone: invoice.residents?.phone ?? null,
          email: invoice.residents?.email ?? null,
        },
      };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["portal-notifications"] });
    },
  });
}
