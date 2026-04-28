import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";

// Fetches the single, persistent gate pass for the caller's HOA.
// RLS lets admins of the HOA and active guards SELECT this row.
export function useGatePass() {
  const { profile } = useAuthStore();
  return useQuery({
    queryKey: ["gate-pass", profile?.hoa_id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("hoa_gate_pass")
        .select("hoa_id, hoa_name, pass_id, access_token, status")
        .eq("hoa_id", profile.hoa_id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!profile?.hoa_id,
    staleTime: 60_000,
  });
}
