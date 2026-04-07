import { create } from "zustand";
import { persist } from "zustand/middleware";
import { supabase } from "../lib/supabase";

export const useAuthStore = create(
  persist(
    (set, get) => ({
      session: null,
      profile: null,       // { id, role, hoa_id, full_name }
      loading: true,

      setSession: (session) => set({ session }),
      setProfile: (profile) => set({ profile }),
      setLoading: (loading) => set({ loading }),

      logout: async () => {
        await supabase.auth.signOut();
        set({ session: null, profile: null });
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

      isAdmin: () => get().profile?.role === "admin",
      isResident: () => get().profile?.role === "resident",
    }),
    {
      name: "hoa-auth",
      partialize: (state) => ({ session: state.session, profile: state.profile }),
    }
  )
);
