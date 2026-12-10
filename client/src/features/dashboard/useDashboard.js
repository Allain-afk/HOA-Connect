import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";

export function useDashboardSummary() {
  const { profile } = useAuthStore();
  return useQuery({
    queryKey: ["dashboard", "summary", profile?.hoa_id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_dashboard_summary", {
        p_hoa_id: profile.hoa_id,
      });
      if (error) throw error;
      return data;
    },
    enabled: !!profile?.hoa_id,
  });
}

export function useDashboardRevenue() {
  const { profile } = useAuthStore();
  return useQuery({
    queryKey: ["dashboard", "revenue", profile?.hoa_id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_monthly_revenue", {
        p_hoa_id: profile.hoa_id,
      });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!profile?.hoa_id,
  });
}

export function useDashboardDelinquents(limit) {
  const { profile } = useAuthStore();
  return useQuery({
    queryKey: ["dashboard", "delinquents", profile?.hoa_id, limit ?? "all"],
    queryFn: async () => {
      const today = new Date().toLocaleDateString("en-CA"); // local YYYY-MM-DD
      let query = supabase
        .from("invoices")
        .select("id, total_due, due_date, period_label, residents!invoices_resident_id_fkey(id, unit_number, owner_name, phone, email), payments!payments_invoice_id_fkey(amount_paid)")
        .eq("hoa_id", profile.hoa_id)
        .in("status", ["overdue", "partial"])
        // A part-paid invoice is delinquent only once its due date has passed.
        .or(`status.eq.overdue,due_date.lt.${today}`)
        .order("due_date", { ascending: true });

      if (limit) query = query.limit(limit);

      const { data, error } = await query;
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!profile?.hoa_id,
  });
}

export function useDashboardRecent(limit = 10) {
  const { profile } = useAuthStore();
  return useQuery({
    queryKey: ["dashboard", "recent", profile?.hoa_id, limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payments")
        .select("id, amount_paid, payment_method, paid_at, residents!payments_resident_id_fkey(unit_number, owner_name), invoices!payments_invoice_id_fkey(period_label)")
        .eq("hoa_id", profile.hoa_id)
        .order("paid_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!profile?.hoa_id,
  });
}

export function useDashboard() {
  const summary = useDashboardSummary();
  const revenue = useDashboardRevenue();
  const delinquents = useDashboardDelinquents(6);
  const recent = useDashboardRecent(6);

  return { summary, revenue, delinquents, recent };
}
