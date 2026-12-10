import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "../../lib/queryClient";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";

export function useVisitorLogs({ limit = 50 } = {}) {
  const { profile } = useAuthStore();
  return useQuery({
    queryKey: ["visitor-logs", profile?.hoa_id, limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("visitor_logs")
        .select("*, visitor_passes!visitor_logs_pass_id_fkey(label, unit_number)")
        .eq("hoa_id", profile.hoa_id)
        .order("entered_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!profile?.hoa_id,
  });
}

// Realtime sub for the live guardhouse feed. Mounting this on the
// /admin/guardhouse page is what makes new entries appear instantly.
export function useVisitorLogsRealtime(hoaId) {
  useEffect(() => {
    if (!hoaId) return undefined;
    const channel = supabase
      .channel(`guardhouse-${hoaId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "visitor_logs", filter: `hoa_id=eq.${hoaId}` },
        () => {
          queryClient.invalidateQueries({ queryKey: ["visitor-logs"] });
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [hoaId]);
}
