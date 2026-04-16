import { useEffect } from "react";
import { queryClient } from "../../lib/queryClient";
import { supabase } from "../../lib/supabase";

function invalidateAdminQueries() {
  queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  queryClient.invalidateQueries({ queryKey: ["residents"] });
  queryClient.invalidateQueries({ queryKey: ["invoices"] });
  queryClient.invalidateQueries({ queryKey: ["payments"] });
}

export function useAdminHoaRealtime(hoaId) {
  useEffect(() => {
    if (!hoaId) return undefined;

    const channel = supabase
      .channel(`admin-hoa-${hoaId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "residents", filter: `hoa_id=eq.${hoaId}` },
        invalidateAdminQueries
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "invoices", filter: `hoa_id=eq.${hoaId}` },
        invalidateAdminQueries
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "payments", filter: `hoa_id=eq.${hoaId}` },
        invalidateAdminQueries
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications", filter: `hoa_id=eq.${hoaId}` },
        invalidateAdminQueries
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [hoaId]);
}

export function useResidentPortalRealtime(profileId, residentId) {
  useEffect(() => {
    if (!profileId) return undefined;

    const channel = supabase.channel(`resident-portal-${profileId}-${residentId ?? "pending"}`);

    channel.on(
      "postgres_changes",
      { event: "*", schema: "public", table: "residents", filter: `user_id=eq.${profileId}` },
      () => {
        queryClient.invalidateQueries({ queryKey: ["portal-resident"] });
      }
    );

    if (residentId) {
      channel
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "invoices", filter: `resident_id=eq.${residentId}` },
          () => {
            queryClient.invalidateQueries({ queryKey: ["portal-invoices"] });
          }
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "payments", filter: `resident_id=eq.${residentId}` },
          () => {
            queryClient.invalidateQueries({ queryKey: ["portal-invoices"] });
          }
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "notifications", filter: `resident_id=eq.${residentId}` },
          () => {
            queryClient.invalidateQueries({ queryKey: ["portal-notifications"] });
          }
        );
    }

    channel.subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profileId, residentId]);
}
