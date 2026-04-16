import { create } from "zustand";
import { persist } from "zustand/middleware";
import { supabase } from "../lib/supabase";

export const useAuthStore = create(
  persist(
    (set, get) => ({
      session: null,
      profile: null,       // { id, role, hoa_id, full_name }
      residentAccess: null, // { id, status, requires_password_change, unit_number, owner_name }
      loading: true,

      setSession: (session) => set({ session }),
      setProfile: (profile) => set({ profile }),
      setResidentAccess: (residentAccess) => set({ residentAccess }),
      setLoading: (loading) => set({ loading }),

      logout: async () => {
        await supabase.auth.signOut();
        set({ session: null, profile: null, residentAccess: null });
      },

      /** Fetch profile from DB after login */
      fetchProfile: async (userId) => {
        const { data, error } = await supabase
          .from("profiles")
          .select("id, role, hoa_id, full_name")
          .eq("id", userId)
          .single();

        if (!error && data) set({ profile: data });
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

        set({ residentAccess: data ?? null });
        return data ?? null;
      },

      isAdmin: () => get().profile?.role === "admin",
      isResident: () => get().profile?.role === "resident",
    }),
    {
      name: "hoa-auth",
      partialize: (state) => ({
        session: state.session,
        profile: state.profile,
        residentAccess: state.residentAccess,
      }),
    }
  )
);
