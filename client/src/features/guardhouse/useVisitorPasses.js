import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";

export function useVisitorPasses(filters = {}) {
  const { profile } = useAuthStore();
  return useQuery({
    queryKey: ["visitor-passes", profile?.hoa_id, filters],
    queryFn: async () => {
      let query = supabase
        .from("visitor_passes")
        .select("*", { count: "exact" })
        .eq("hoa_id", profile.hoa_id)
        .order("created_at", { ascending: false });
      if (filters.activeOnly) query = query.eq("status", "active");
      const { data, error, count } = await query;
      if (error) throw error;
      return { data: data ?? [], count: count ?? 0 };
    },
    enabled: !!profile?.hoa_id,
  });
}

export function useCreateVisitorPass() {
  const qc = useQueryClient();
  const { profile } = useAuthStore();
  return useMutation({
    mutationFn: async (input) => {
      const label = String(input.label ?? "").trim();
      const unitNumber = String(input.unit_number ?? "").trim();
      const validUntil = input.valid_until;
      if (!label) throw new Error("Pass label is required.");
      if (!unitNumber) throw new Error("Unit / access point is required.");
      if (!validUntil) throw new Error("Valid-until time is required.");

      const validFrom = input.valid_from
        ? new Date(input.valid_from).toISOString()
        : new Date().toISOString();
      const validUntilIso = new Date(validUntil).toISOString();
      if (new Date(validUntilIso) <= new Date(validFrom)) {
        throw new Error("Valid-until must be after valid-from.");
      }

      const maxUses =
        input.max_uses === "" || input.max_uses == null
          ? null
          : Math.max(1, Number(input.max_uses));

      const { data, error } = await supabase
        .from("visitor_passes")
        .insert({
          hoa_id: profile.hoa_id,
          label,
          unit_number: unitNumber,
          valid_from: validFrom,
          valid_until: validUntilIso,
          max_uses: maxUses,
          created_by: profile.id,
        })
        .select("*")
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["visitor-passes"] });
      toast.success("Visitor pass created");
    },
    onError: (error) => {
      toast.error("Could not create pass", { description: error.message });
    },
  });
}

export function useRevokeVisitorPass() {
  const qc = useQueryClient();
  return useMutation({
    // Calls the SECURITY DEFINER function so revoked_by/revoked_at are
    // set by the database. Direct UPDATE on visitor_passes is blocked
    // by REVOKE in migration 014.
    mutationFn: async (id) => {
      const { error } = await supabase.rpc("revoke_visitor_pass", { pass_id: id });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["visitor-passes"] });
      toast.success("Pass revoked");
    },
    onError: (error) => {
      toast.error("Could not revoke pass", { description: error.message });
    },
  });
}
