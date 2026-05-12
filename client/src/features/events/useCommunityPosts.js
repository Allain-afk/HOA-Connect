import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";

// Shared SELECT projection. Used by both admin and portal queries so we don't
// accidentally drift between callers when adding columns.
const FIELDS =
  "id, hoa_id, kind, title, description, location, event_start, event_end, status, created_at, updated_at";

const ADMIN_KEY = ["community-posts"];
const PORTAL_KEY = ["portal-community-posts"];

// ─── Admin: full list (no status filter at the query layer — UI filters). ──
// We pull all kinds + all statuses so the admin page's filter strip can show
// accurate counts for every tab including "Archived". Bounded at 500 rows.
export function useCommunityPosts() {
  const hoaId = useAuthStore((s) => s.profile?.hoa_id);
  return useQuery({
    queryKey: [...ADMIN_KEY, hoaId],
    enabled: !!hoaId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("community_events")
        .select(FIELDS)
        .eq("hoa_id", hoaId)
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data ?? [];
    },
  });
}

// ─── Resident portal: active posts only. Mixed kinds — the caller splits. ─
// `enabled` lets the portal lazy-fetch only when the modal opens, matching the
// existing pattern in ResidentPortal.
export function usePortalCommunityPosts(hoaId, enabled) {
  return useQuery({
    queryKey: [...PORTAL_KEY, hoaId],
    enabled: !!hoaId && !!enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("community_events")
        .select(FIELDS)
        .eq("hoa_id", hoaId)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });
}

// ─── Mutations. ────────────────────────────────────────────────────────────
export function useCreatePost() {
  const qc = useQueryClient();
  const hoaId = useAuthStore((s) => s.profile?.hoa_id);
  return useMutation({
    mutationFn: async (input) => {
      const payload = normalizeInput(input, hoaId);
      const { data, error } = await supabase
        .from("community_events")
        .insert(payload)
        .select(FIELDS)
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useUpdatePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }) => {
      // normalizeInput ignores hoaId when partial:true, so pass null.
      const payload = normalizeInput(patch, null, { partial: true });
      const { data, error } = await supabase
        .from("community_events")
        .update(payload)
        .eq("id", id)
        .select(FIELDS)
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useDeletePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from("community_events").delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: () => invalidateAll(qc),
  });
}

function invalidateAll(qc) {
  qc.invalidateQueries({ queryKey: ADMIN_KEY });
  qc.invalidateQueries({ queryKey: PORTAL_KEY });
}

// ─── Helpers exported for test/UI reuse. ───────────────────────────────────
// normalizeInput strips event-only fields when the post is an announcement,
// trims strings, and folds empties to null. With `partial: true` (used by
// useUpdatePost) only the fields the caller actually supplied are emitted.
export function normalizeInput(input, hoaId, { partial = false } = {}) {
  const out = {};
  if (!partial) out.hoa_id = hoaId;

  if (input.kind !== undefined) out.kind = input.kind;
  if (input.title !== undefined) out.title = input.title.trim();
  if (input.description !== undefined) {
    const trimmed = input.description?.trim();
    out.description = trimmed ? trimmed : null;
  }
  if (input.status !== undefined) out.status = input.status;

  const isAnnouncement = input.kind === "announcement";
  // A caller "touches" the event-only fields if they passed any of them
  // (even as undefined or empty), or this is a full insert (the caller is
  // committing every field by definition).
  const touchesEventFields =
    !partial ||
    Object.prototype.hasOwnProperty.call(input, "location") ||
    Object.prototype.hasOwnProperty.call(input, "event_start") ||
    Object.prototype.hasOwnProperty.call(input, "event_end");

  if (isAnnouncement) {
    // Only force-null when the caller is touching those fields. Avoids
    // clobbering existing data on a status-only patch.
    if (touchesEventFields) {
      out.location = null;
      out.event_start = null;
      out.event_end = null;
    }
  } else {
    if (input.location !== undefined) {
      const trimmed = input.location?.trim();
      out.location = trimmed ? trimmed : null;
    }
    if (input.event_start !== undefined) out.event_start = input.event_start || null;
    if (input.event_end !== undefined) out.event_end = input.event_end || null;
  }
  return out;
}

export { FIELDS };
