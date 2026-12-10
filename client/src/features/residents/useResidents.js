import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fetchAll } from "../../lib/fetchAll";
import { ilikeAny } from "../../lib/search";
import { invokeSupabaseFunction, supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";

export function useResidents(filters = {}) {
  const { profile } = useAuthStore();
  const page = filters.page || 1;
  const pageSize = filters.pageSize || 20;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  return useQuery({
    queryKey: ["residents", profile?.hoa_id, filters],
    queryFn: async () => {
      let query = supabase
        .from("residents")
        .select("*, invoices!invoices_resident_id_fkey(status, period_month, period_year, total_due, due_date)", { count: "exact" })
        .eq("hoa_id", profile.hoa_id)
        .order("unit_number")
        .range(from, to);

      if (filters.status) query = query.eq("status", filters.status);
      const search = ilikeAny(["owner_name", "unit_number", "email"], filters.search ?? "");
      if (search) query = query.or(search);

      const { data, error, count } = await query;
      if (error) throw error;
      return { data, count };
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
    onSuccess: (data) => {
      toast.success("Resident created", {
        description: `Successfully added ${data.owner_name} to Unit ${data.unit_number}.`,
      });
      qc.invalidateQueries({ queryKey: ["residents"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => {
      toast.error("Failed to create resident", {
        description: error.message,
      });
    }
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
    onMutate: async (updatedResident) => {
      await qc.cancelQueries({ queryKey: ["residents"] });
      const previousResidents = qc.getQueryData(["residents"]);

      qc.setQueryData(["residents"], (old) => {
        if (!old) return old;
        return {
          ...old,
          data: old.data.map(res => res.id === updatedResident.id ? { ...res, ...updatedResident } : res)
        };
      });

      return { previousResidents };
    },
    onSuccess: (data) => {
      toast.success("Resident updated", {
        description: `Changes to ${data.owner_name} have been saved.`,
      });
    },
    onError: (err, variables, context) => {
      qc.setQueryData(["residents"], context.previousResidents);
      toast.error("Update failed", {
        description: err.message,
      });
    },
    onSettled: () => {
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
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ["residents"] });
      const previousResidents = qc.getQueryData(["residents"]);

      qc.setQueryData(["residents"], (old) => {
        if (!old) return old;
        return {
          ...old,
          data: old.data.map(res => res.id === id ? { ...res, status: "inactive" } : res)
        };
      });

      return { previousResidents };
    },
    onSuccess: () => {
      toast.success("Resident deactivated");
    },
    onError: (err, id, context) => {
      qc.setQueryData(["residents"], context.previousResidents);
      toast.error("Deactivation failed", {
        description: err.message,
      });
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["residents"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

// Counts across the whole directory, not just the page on screen.
export function useResidentStats() {
  const { profile } = useAuthStore();

  return useQuery({
    queryKey: ["residents", "stats", profile?.hoa_id],
    queryFn: async () => {
      const count = () => supabase.from("residents").select("id", { count: "exact", head: true }).eq("hoa_id", profile.hoa_id);
      const results = await Promise.all([count(), count().eq("status", "active"), count().not("user_id", "is", null)]);
      const failed = results.find((result) => result.error);
      if (failed) throw failed.error;
      const [total, active, withAccess] = results.map((result) => result.count);
      return { total, active, withAccess };
    },
    enabled: !!profile?.hoa_id,
  });
}

// Every resident, for pickers that must not stop at the first page.
export function useResidentOptions({ enabled = true } = {}) {
  const { profile } = useAuthStore();

  return useQuery({
    queryKey: ["residents", "options", profile?.hoa_id],
    queryFn: () =>
      fetchAll(() =>
        supabase
          .from("residents")
          .select("id, unit_number, owner_name, status")
          .eq("hoa_id", profile.hoa_id)
          .order("unit_number")
      ),
    enabled: !!profile?.hoa_id && enabled,
  });
}

export function useActiveResidents() {
  const { profile } = useAuthStore();

  return useQuery({
    queryKey: ["residents", "active", profile?.hoa_id],
    queryFn: () =>
      fetchAll(() =>
        supabase
          .from("residents")
          .select("id, unit_number, owner_name, email, status, user_id, default_due_day")
          .eq("hoa_id", profile.hoa_id)
          .eq("status", "active")
          .order("unit_number")
      ),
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
      toast.success("Portal access provisioned", {
        description: "Share the temporary credentials with the resident through your HOA’s approved channel.",
      });
      qc.invalidateQueries({ queryKey: ["residents"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => {
      toast.error("Provisioning failed", {
        description: error.message,
      });
    }
  });
}
