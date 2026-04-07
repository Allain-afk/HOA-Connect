import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";

export function useInvoices(filters = {}) {
  const { profile } = useAuthStore();
  return useQuery({
    queryKey: ["invoices", profile?.hoa_id, filters],
    queryFn: async () => {
      let query = supabase
        .from("invoices")
        .select("*, residents(unit_number, owner_name, email, phone)")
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
    enabled: !!profile?.hoa_id,
  });
}

export function useGenerateInvoices() {
  const qc = useQueryClient();
  const { profile } = useAuthStore();
  return useMutation({
    mutationFn: async ({ month, year }) => {
      // Fetch active residents
      const { data: residents, error: resErr } = await supabase
        .from("residents")
        .select("id, monthly_dues, owner_name")
        .eq("hoa_id", profile.hoa_id)
        .eq("status", "active");
      if (resErr) throw resErr;

      // Find existing invoices for this period
      const { data: existing } = await supabase
        .from("invoices")
        .select("resident_id")
        .eq("hoa_id", profile.hoa_id)
        .eq("period_month", month)
        .eq("period_year", year);

      const existingIds = new Set((existing ?? []).map((e) => e.resident_id));
      const toCreate = residents.filter((r) => !existingIds.has(r.id));

      if (toCreate.length === 0) return { created: 0, skipped: existingIds.size };

      // Due date: 10th of billing month
      const dueDate = new Date(year, month - 1, 10).toISOString().split("T")[0];
      const monthLabel = new Date(year, month - 1).toLocaleString("en-PH", { month: "long" });

      const invoices = toCreate.map((r) => ({
        hoa_id: profile.hoa_id,
        resident_id: r.id,
        period_label: `${monthLabel} ${year}`,
        period_month: month,
        period_year: year,
        amount_due: r.monthly_dues,
        penalty_amount: 0, // ₱5 penalty applied to OVERDUE invoices at generation time
        due_date: dueDate,
        status: "pending",
      }));

      const { error: insertErr } = await supabase.from("invoices").insert(invoices);
      if (insertErr) throw insertErr;

      return { created: toCreate.length, skipped: existingIds.size };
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
      const { error } = await supabase.from("invoices").update({ status: "void" }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useSendNotification() {
  return useMutation({
    mutationFn: async ({ invoiceId, residentId, type = "reminder" }) => {
      // Fetch resident contact info
      const { data: resident } = await supabase
        .from("residents")
        .select("phone, email, owner_name")
        .eq("id", residentId)
        .single();

      const { data: invoice } = await supabase
        .from("invoices")
        .select("total_due, due_date, period_label")
        .eq("id", invoiceId)
        .single();

      // Stub: log to console (future: call Supabase Edge Function)
      console.log("[SMS STUB]", {
        to: resident?.phone,
        message: `Hi ${resident?.owner_name}, your HOA dues of ₱${invoice?.total_due} for ${invoice?.period_label} are due on ${invoice?.due_date}. Invoice ref: #${invoiceId.slice(0, 8)}`,
      });
      console.log("[EMAIL STUB]", { to: resident?.email });

      // Mark invoice as notified
      await supabase
        .from("invoices")
        .update({ notified_at: new Date().toISOString() })
        .eq("id", invoiceId);

      return { status: "simulated" };
    },
  });
}
