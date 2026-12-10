import { useCallback } from "react";
import { toast } from "sonner";
import { useAuthStore } from "../../store/authStore";

// One sign-out handler for every shell, with a message if it fails.
export function useSignOut() {
  const logout = useAuthStore((state) => state.logout);
  return useCallback(async () => {
    try {
      await logout();
    } catch (error) {
      toast.error("Could not sign out", { description: error.message });
    }
  }, [logout]);
}
