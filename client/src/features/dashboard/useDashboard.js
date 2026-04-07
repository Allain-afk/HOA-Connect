import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";
import { queryClient } from "../../lib/queryClient";

export function useDashboard() {
  const { profile } = useAuthStore();

  // Subscribe to real-time payment inserts to refresh dashboard live
  useEffect(() => {
    if (!profile?.hoa_id) return;
    const channel = supabase
      .channel("payments-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "payments", filter: `hoa_id=eq.${profile.hoa_id}` },
        () => {
          queryClient.invalidateQueries({ queryKey: ["dashboard"] });
          queryClient.invalidateQueries({ queryKey: ["invoices"] });
        }
      )
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [profile?.hoa_id]);

  const summary = useQuery({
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

  const revenue = useQuery({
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

  const delinquents = useQuery({
    queryKey: ["dashboard", "delinquents", profile?.hoa_id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("invoices")
        .select("id, total_due, due_date, period_label, residents(id, unit_number, owner_name, phone, email)")
        .eq("hoa_id", profile.hoa_id)
        .in("status", ["overdue", "partial"])
        .order("due_date", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!profile?.hoa_id,
  });

  const recent = useQuery({
    queryKey: ["dashboard", "recent", profile?.hoa_id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payments")
        .select("id, amount_paid, payment_method, paid_at, residents(unit_number, owner_name), invoices(period_label)")
        .eq("hoa_id", profile.hoa_id)
        .order("paid_at", { ascending: false })
        .limit(10);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!profile?.hoa_id,
  });

  return { summary, revenue, delinquents, recent };
}
