import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";

export function ProtectedRoute({ children, requiredRole, allowPasswordSetup = false }) {
  const location = useLocation();
  const { session, profile, residentAccess, loading } = useAuthStore();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!session) return <Navigate to="/" replace />;

  if (!profile) return <Navigate to="/login" replace />;

  if (requiredRole && profile.role !== requiredRole) {
    if (profile?.role === "admin") return <Navigate to="/admin" replace />;
    if (profile?.role === "guard") return <Navigate to="/guardhouse" replace />;
    return <Navigate to="/portal" replace />;
  }

  if (profile?.role === "resident") {
    const setupPath = "/portal/setup-password";
    const requiresPasswordChange = residentAccess?.requires_password_change === true;

    if (requiresPasswordChange && !allowPasswordSetup) {
      return <Navigate to={setupPath} replace />;
    }

    if (!requiresPasswordChange && location.pathname === setupPath) {
      return <Navigate to="/portal" replace />;
    }
  }

  return children;
}
