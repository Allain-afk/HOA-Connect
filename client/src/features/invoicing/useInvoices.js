import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";

export function useInvoices(filters = {}, options = {}) {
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
    enabled: !!profile?.hoa_id && (options.enabled ?? true),
  });
}

export function useGenerateInvoices() {
  const qc = useQueryClient();
  const { profile } = useAuthStore();

  return useMutation({
    mutationFn: async ({ month, year, residentId }) => {
      let residentQuery = supabase
        .from("residents")
        .select("id, monthly_dues, owner_name, unit_number")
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
        .eq("period_month", month)
        .eq("period_year", year);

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

      const dueDate = new Date(year, month - 1, 10).toISOString().split("T")[0];
      const monthLabel = new Date(year, month - 1).toLocaleString("en-PH", {
        month: "long",
      });

      const invoices = toCreate.map((resident) => ({
        hoa_id: profile.hoa_id,
        resident_id: resident.id,
        period_label: `${monthLabel} ${year}`,
        period_month: month,
        period_year: year,
        amount_due: resident.monthly_dues,
        penalty_amount: 0, // PHP 5 penalty is applied to overdue invoices later in the cycle.
        due_date: dueDate,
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
      const { error } = await supabase
        .from("invoices")
        .update({ status: "void" })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useSendNotification() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ invoiceId, residentId }) => {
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

      console.log("[SMS STUB]", {
        to: resident?.phone,
        message: `Hi ${resident?.owner_name}, your HOA dues of PHP ${invoice?.total_due} for ${invoice?.period_label} are due on ${invoice?.due_date}. Invoice ref: #${invoiceId.slice(0, 8)}`,
      });
      console.log("[EMAIL STUB]", { to: resident?.email });

      await supabase
        .from("invoices")
        .update({ notified_at: new Date().toISOString() })
        .eq("id", invoiceId);

      return { status: "simulated" };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
