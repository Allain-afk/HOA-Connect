import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";

const SELECT = `
  id,
  title,
  details,
  preferred_schedule,
  status,
  admin_response,
  admin_response_at,
  created_at,
  updated_at,
  resident:residents!maintenance_requests_resident_id_fkey (
    id,
    unit_number,
    owner_name,
    email,
    phone
  )
`;

export function useAdminMaintenanceRequests() {
  const { profile } = useAuthStore();
  return useQuery({
    queryKey: ["admin-maintenance", profile?.hoa_id],
    enabled: !!profile?.hoa_id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("maintenance_requests")
        .select(SELECT)
        .eq("hoa_id", profile.hoa_id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useUpdateMaintenanceRequest() {
  const qc = useQueryClient();
  const { session } = useAuthStore();

  return useMutation({
    mutationFn: async ({ id, status, response }) => {
      const update = {};
      if (status !== undefined) update.status = status;
      if (response !== undefined) {
        const trimmed = (response ?? "").trim();
        update.admin_response = trimmed || null;
        update.admin_response_at = trimmed ? new Date().toISOString() : null;
        update.admin_response_by = trimmed ? session?.user?.id ?? null : null;
      }

      const { data, error } = await supabase
        .from("maintenance_requests")
        .update(update)
        .eq("id", id)
        .select(SELECT)
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-maintenance"] });
      qc.invalidateQueries({ queryKey: ["portal-maintenance"] });
    },
  });
}
