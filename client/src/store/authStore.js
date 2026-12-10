import { toast } from "sonner";
import { create } from "zustand";
import { queryClient } from "../lib/queryClient";
import { supabase } from "../lib/supabase";

export const useAuthStore = create(
    (set, get) => ({
      session: null,
      profile: null,       // { id, role, hoa_id, full_name }
      residentAccess: null, // { id, status, requires_password_change, unit_number, owner_name }
      loading: true,

      setSession: (session) => {
        if (get().session?.user?.id !== session?.user?.id) {
          queryClient.clear();
          set({ profile: null, residentAccess: null });
        }
        set({ session });
      },
      setProfile: (profile) => set({ profile }),
      setResidentAccess: (residentAccess) => set({ residentAccess }),
      setLoading: (loading) => set({ loading }),

      logout: async () => {
        const { error } = await supabase.auth.signOut();
        // Supabase keeps the session when the server cannot be reached. Say so
        // rather than showing a signed-out screen that a reload would undo.
        if (error) {
          toast.error("Could not sign out", { description: "Check your connection and try again." });
          return;
        }
        queryClient.clear();
        set({ session: null, profile: null, residentAccess: null });
      },

      /** Fetch profile from DB after login */
      fetchProfile: async (userId) => {
        const { data, error } = await supabase
          .from("profiles")
          .select("id, role, hoa_id, full_name")
          .eq("id", userId)
          .single();

        if (get().session?.user?.id === userId) set({ profile: error ? null : data });
        return data;
      },

      fetchResidentAccess: async (userId) => {
        const { data, error } = await supabase
          .from("residents")
          .select("id, status, requires_password_change, unit_number, owner_name")
          .eq("user_id", userId)
          .maybeSingle();

        if (error) {
          set({ residentAccess: null });
          return null;
        }

        if (get().session?.user?.id === userId) set({ residentAccess: data ?? null });
        return data ?? null;
      },

      isAdmin: () => get().profile?.role === "admin",
      isResident: () => get().profile?.role === "resident",
    })
);
