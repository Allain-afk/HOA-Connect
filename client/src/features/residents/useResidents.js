import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { invokeSupabaseFunction, supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";

export function useResidents() {
  const { profile } = useAuthStore();
  return useQuery({
    queryKey: ["residents", profile?.hoa_id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("residents")
        .select("*, invoices(status, period_month, period_year, total_due, due_date)")
        .eq("hoa_id", profile.hoa_id)
        .order("unit_number");
      if (error) throw error;
      return data;
    },
    enabled: !!profile?.hoa_id,
  });
}

export function useCreateResident() {
  const qc = useQueryClient();
  const { profile } = useAuthStore();
  return useMutation({
    mutationFn: async (resident) => {
      const { data, error } = await supabase
        .from("residents")
        .insert({ ...resident, hoa_id: profile.hoa_id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["residents"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdateResident() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }) => {
      const { data, error } = await supabase
        .from("residents")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["residents"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useDeactivateResident() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase
        .from("residents")
        .update({ status: "inactive" })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["residents"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useActiveResidents() {
  const { profile } = useAuthStore();

  return useQuery({
    queryKey: ["residents", "active", profile?.hoa_id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("residents")
        .select("id, unit_number, owner_name, email, status, user_id, default_due_day")
        .eq("hoa_id", profile.hoa_id)
        .eq("status", "active")
        .order("unit_number");

      if (error) throw error;
      return data ?? [];
    },
    enabled: !!profile?.hoa_id,
  });
}

export function useProvisionResidentAccess() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ residentId, email, fullName }) =>
      invokeSupabaseFunction("admin-provision-resident-access", {
        resident_id: residentId,
        email,
        full_name: fullName,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["residents"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
