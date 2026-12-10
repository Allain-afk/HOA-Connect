import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { callPublicFunction } from "../../lib/publicFunction";
import { invokeSupabaseFunction, supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";

export function usePortalData() {
  const { profile } = useAuthStore();

  const resident = useQuery({
    queryKey: ["portal-resident", profile?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("residents").select("*").eq("user_id", profile.id).maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!profile?.id,
  });
  const residentId = resident.data?.id;

  const invoices = useQuery({
    queryKey: ["portal-invoices", residentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("invoices")
        .select("*, payments!payments_invoice_id_fkey(amount_paid, paid_at, payment_method, reference_no)")
        .eq("resident_id", residentId)
        .order("period_year", { ascending: false })
        .order("period_month", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!residentId,
  });

  const notifications = useQuery({
    queryKey: ["portal-notifications", residentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("id, type, title, message, amount_due, due_date, created_at")
        .eq("resident_id", residentId)
        .is("read_at", null)
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!residentId,
  });

  const requests = useQuery({
    queryKey: ["portal-maintenance", residentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("maintenance_requests")
        .select("id, title, details, preferred_schedule, status, admin_response, admin_response_at, created_at")
        .eq("resident_id", residentId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!residentId,
  });

  return { resident, invoices, notifications, requests };
}

export function useCreateRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload) => {
      const { error } = await supabase.from("maintenance_requests").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["portal-maintenance"] }),
  });
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("id", id)
        .is("read_at", null);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["portal-notifications"] }),
  });
}

// Demo checkout is off unless the server enables it, so ask the server instead
// of offering a button that can only fail.
export function useDemoCheckoutAvailable(paymentToken) {
  return useQuery({
    queryKey: ["demo-checkout", paymentToken],
    queryFn: async () => {
      try {
        const result = await callPublicFunction("mock-pay-public", { token: paymentToken, action: "lookup" });
        return result?.ok === true;
      } catch {
        return false;
      }
    },
    enabled: !!paymentToken,
    retry: false,
    staleTime: 60_000,
  });
}

export function useDemoPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ invoiceId, provider, mockReference }) =>
      invokeSupabaseFunction("resident-mock-pay-invoice", {
        invoice_id: invoiceId,
        provider,
        mock_reference: mockReference,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["portal-invoices"] }),
  });
}
