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

    const syncAuthState = async (session) => {
      setSession(session);

      if (!session?.user?.id) {
        setProfile(null);
        setResidentAccess(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      const profile = await fetchProfile(session.user.id);

      if (profile?.role === "resident") {
        await fetchResidentAccess(session.user.id);
      } else {
        setResidentAccess(null);
      }

      if (!disposed) {
        setLoading(false);
      }
    };

    // Get current session on mount
    supabase.auth.getSession().then(({ data: { session } }) => {
      syncAuthState(session);
    });

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      syncAuthState(session);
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
