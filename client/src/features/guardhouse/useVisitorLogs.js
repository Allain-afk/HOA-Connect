import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { fetchAll } from "../../lib/fetchAll";
import { queryClient } from "../../lib/queryClient";
import { ilikeAny } from "../../lib/search";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";

const SELECT = "*, visitor_passes!visitor_logs_pass_id_fkey(label, unit_number)";

// Pass labels live on another table, so match them first and search by pass id.
async function searchFilter(hoaId, text) {
  const columns = ilikeAny(["visitor_name", "unit_number", "vehicle_plate", "phone"], text);
  if (!columns) return null;
  const { data, error } = await supabase
    .from("visitor_passes")
    .select("id")
    .eq("hoa_id", hoaId)
    .or(ilikeAny(["label"], text))
    .limit(100);
  if (error) throw error;
  return data.length ? `${columns},pass_id.in.(${data.map((pass) => pass.id).join(",")})` : columns;
}

// status: "" for all, "flagged" for anything not allowed, or one pass status.
// from/to are Date objects.
function logsQuery(hoaId, { status, from, to }, search, options) {
  let query = supabase
    .from("visitor_logs")
    .select(options?.head ? "id" : SELECT, options)
    .eq("hoa_id", hoaId);
  if (status === "flagged") query = query.neq("pass_status_at_entry", "valid");
  else if (status) query = query.eq("pass_status_at_entry", status);
  if (from) query = query.gte("entered_at", from.toISOString());
  if (to) query = query.lte("entered_at", to.toISOString());
  if (search) query = query.or(search);
  return query;
}

const ordered = (query) => query.order("entered_at", { ascending: false }).order("id");

export function useVisitorLogPage({ search = "", status = "", from = null, to = null, page = 1, pageSize = 25 }) {
  const { profile } = useAuthStore();
  const filters = { status, from, to };
  return useQuery({
    queryKey: ["visitor-logs", "page", profile?.hoa_id, search, status, from?.getTime(), to?.getTime(), page, pageSize],
    queryFn: async () => {
      const match = await searchFilter(profile.hoa_id, search);
      const start = (page - 1) * pageSize;
      const { data, error, count } = await ordered(logsQuery(profile.hoa_id, filters, match, { count: "exact" })).range(
        start,
        start + pageSize - 1
      );
      if (error) throw error;
      return { rows: data, count };
    },
    placeholderData: keepPreviousData,
    enabled: !!profile?.hoa_id,
  });
}

// Every entry matching the filters, for the CSV export.
export async function fetchVisitorLogs(hoaId, { search = "", status = "", from = null, to = null }) {
  const match = await searchFilter(hoaId, search);
  return fetchAll(() => ordered(logsQuery(hoaId, { status, from, to }, match)));
}

export function useRecentVisitorLogs(limit = 12) {
  const { profile } = useAuthStore();
  return useQuery({
    queryKey: ["visitor-logs", "recent", profile?.hoa_id, limit],
    queryFn: async () => {
      const { data, error } = await ordered(logsQuery(profile.hoa_id, {}, null)).limit(limit);
      if (error) throw error;
      return data;
    },
    refetchInterval: 30_000, // safety net if the live connection drops
    enabled: !!profile?.hoa_id,
  });
}

// Exact totals for a day, counted in the database rather than from a short list.
export function useVisitorCounts(since) {
  const { profile } = useAuthStore();
  return useQuery({
    queryKey: ["visitor-logs", "counts", profile?.hoa_id, since.getTime()],
    queryFn: async () => {
      const count = (status) => logsQuery(profile.hoa_id, { status, from: since }, null, { count: "exact", head: true });
      const [all, flagged] = await Promise.all([count(""), count("flagged")]);
      if (all.error || flagged.error) throw all.error ?? flagged.error;
      return { total: all.count, flagged: flagged.count, allowed: all.count - flagged.count };
    },
    refetchInterval: 60_000,
    enabled: !!profile?.hoa_id,
  });
}

// Live feed of new check-ins. Returns whether the connection is up.
export function useVisitorLogsRealtime(hoaId) {
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (!hoaId) return undefined;
    const channel = supabase
      .channel(`visitor-logs-${hoaId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "visitor_logs", filter: `hoa_id=eq.${hoaId}` },
        () => queryClient.invalidateQueries({ queryKey: ["visitor-logs"] })
      )
      .subscribe((state) => setLive(state === "SUBSCRIBED"));
    return () => {
      supabase.removeChannel(channel);
    };
  }, [hoaId]);
  return live;
}

export function useManualVisitorCheckin() {
  return useMutation({
    mutationFn: async ({ visitor_name, purpose, unit_number, vehicle_plate, phone }) => {
      const { data, error } = await supabase.rpc("guard_manual_visitor_checkin", {
        p_name: visitor_name.trim(),
        p_purpose: purpose,
        p_unit: unit_number.trim(),
        p_vehicle: vehicle_plate?.trim() || null,
        p_phone: phone?.trim() || null,
      });
      if (error) {
        if (error.code === "PGRST202" || error.message?.includes("guard_manual_visitor_checkin")) {
          throw new Error(
            "Manual check-in RPC is not installed yet. Run supabase/023_guard_manual_checkin.sql in Supabase."
          );
        }
        throw error;
      }
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["visitor-logs"] });
    },
  });
}
