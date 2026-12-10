import { useEffect } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { queryClient } from "./lib/queryClient";
import { AppRouter } from "./router";
import { supabase } from "./lib/supabase";
import { useAuthStore } from "./store/authStore";

function AuthSync() {
  const { setSession, setProfile, setResidentAccess, fetchProfile, fetchResidentAccess, setLoading } = useAuthStore();

  useEffect(() => {
    let disposed = false;
    let revision = 0;

    const syncAuthState = async (session) => {
      const currentRevision = ++revision;
      if (disposed) return;
      setSession(session);

      if (!session?.user?.id) {
        setProfile(null);
        setResidentAccess(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      const profile = await fetchProfile(session.user.id);

      if (disposed || currentRevision !== revision) return;
      if (profile?.role === "resident") {
        await fetchResidentAccess(session.user.id);
      } else {
        setResidentAccess(null);
      }

      if (!disposed && currentRevision === revision) {
        setLoading(false);
      }
    };

    // Get current session on mount
    // Remove the old duplicate auth cache; Supabase owns session persistence.
    localStorage.removeItem("hoa-auth");
    supabase.auth.getSession().then(({ data: { session } }) => {
      syncAuthState(session);
    });

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      // Avoid making Supabase requests while its auth callback lock is held.
      setTimeout(() => { if (!disposed) void syncAuthState(session); }, 0);
    });

    return () => {
      disposed = true;
      subscription.unsubscribe();
    };
  }, [
    fetchProfile,
    fetchResidentAccess,
    setLoading,
    setProfile,
    setResidentAccess,
    setSession,
  ]);

  return null;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthSync />
      <AppRouter />
      <Toaster position="top-right" richColors closeButton />
    </QueryClientProvider>
  );
}
