import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { invokeSupabaseFunction, supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";

export function useGuardAssignments() {
  const { profile } = useAuthStore();
  return useQuery({
    queryKey: ["guard-assignments", profile?.hoa_id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("guard_assignments")
        .select("user_id, hoa_id, display_name, status, created_at")
        .eq("hoa_id", profile.hoa_id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!profile?.hoa_id,
  });
}

export function useProvisionGuardAccess() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ email, displayName }) => {
      return invokeSupabaseFunction("admin-provision-guard-access", {
        email,
        display_name: displayName,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["guard-assignments"] });
      toast.success("Guard access provisioned");
    },
    onError: (error) => {
      toast.error("Could not provision guard", { description: error.message });
    },
  });
}

export function useToggleGuardStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, status }) => {
      const { error } = await supabase
        .from("guard_assignments")
        .update({ status })
        .eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["guard-assignments"] });
    },
    onError: (error) => {
      toast.error("Could not update guard status", { description: error.message });
    },
  });
}
