import { Navigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";

export function ProtectedRoute({ children, requiredRole }) {
  const { session, profile, loading } = useAuthStore();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!session) return <Navigate to="/login" replace />;

  if (requiredRole && profile?.role !== requiredRole) {
    if (profile?.role === "admin") return <Navigate to="/admin" replace />;
    return <Navigate to="/portal" replace />;
  }

  return children;
}
