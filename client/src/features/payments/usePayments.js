import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";

export function usePayments(filters = {}) {
  const { profile } = useAuthStore();
  const residentId = filters.residentId;
  const page = filters.page || 1;
  const pageSize = filters.pageSize || 20;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  return useQuery({
    queryKey: ["payments", profile?.hoa_id, filters],
    queryFn: async () => {
      let query = supabase
        .from("payments")
        .select("*, residents!payments_resident_id_fkey(unit_number, owner_name), invoices!payments_invoice_id_fkey(period_label, total_due)", { count: "exact" })
        .eq("hoa_id", profile.hoa_id)
        .order("paid_at", { ascending: false })
        .range(from, to);

      if (residentId) query = query.eq("resident_id", residentId);

      const { data, error, count } = await query;
      if (error) throw error;
      return { data, count };
    },
    enabled: !!profile?.hoa_id,
  });
}

export function useRecordPayment() {
  const qc = useQueryClient();
  const { profile } = useAuthStore();
  return useMutation({
    mutationFn: async (payment) => {
      const { data: invoice, error: invoiceError } = await supabase
        .from("invoices")
        .select("id, hoa_id, resident_id, status, total_due, payments!payments_invoice_id_fkey(amount_paid)")
        .eq("id", payment.invoice_id)
        .single();

      if (invoiceError) throw invoiceError;
      if (!invoice) throw new Error("Invoice was not found.");

      if (invoice.hoa_id !== profile.hoa_id) {
        throw new Error("Invoice is outside of your HOA scope.");
      }

      if (invoice.resident_id !== payment.resident_id) {
        throw new Error("Selected resident does not match the invoice.");
      }

      if (invoice.status === "void") {
        throw new Error("Cannot record payment for a deleted or void invoice.");
      }

      const alreadyPaid = (invoice.payments ?? []).reduce(
        (sum, row) => sum + Number(row?.amount_paid ?? 0),
        0
      );
      const remainingDue = Math.max(Number(invoice.total_due ?? 0) - alreadyPaid, 0);
      const amountPaid = Number(payment.amount_paid ?? 0);

      if (amountPaid <= 0) {
        throw new Error("Payment amount must be greater than zero.");
      }

      if (amountPaid > remainingDue) {
        throw new Error(
          `Payment exceeds the remaining due of PHP ${remainingDue.toFixed(2)}.`
        );
      }

      const { data, error } = await supabase
        .from("payments")
        .insert({ ...payment, hoa_id: profile.hoa_id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      toast.success("Payment recorded", {
        description: `Successfully recorded PHP ${Number(data.amount_paid).toFixed(2)} payment.`,
      });
      qc.invalidateQueries({ queryKey: ["payments"] });
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => {
      toast.error("Failed to record payment", {
        description: error.message,
      });
    }
  });
}
