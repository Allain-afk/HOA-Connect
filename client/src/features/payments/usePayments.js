import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";

export function usePayments(residentId) {
  const { profile } = useAuthStore();
  return useQuery({
    queryKey: ["payments", profile?.hoa_id, residentId],
    queryFn: async () => {
      let query = supabase
        .from("payments")
        .select("*, residents(unit_number, owner_name), invoices(period_label, total_due)")
        .eq("hoa_id", profile.hoa_id)
        .order("paid_at", { ascending: false });

      if (residentId) query = query.eq("resident_id", residentId);

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: !!profile?.hoa_id,
  });
}

export function useRecordPayment() {
  const qc = useQueryClient();
  const { profile } = useAuthStore();
  return useMutation({
    mutationFn: async (payment) => {
      const { data, error } = await supabase
        .from("payments")
        .insert({ ...payment, hoa_id: profile.hoa_id })
        .select()
        .single();
      if (error) throw error;
      return data;
      // NOTE: Auto-reconciliation trigger fires automatically in PostgreSQL
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payments"] });
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
