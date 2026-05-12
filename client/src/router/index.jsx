import { createBrowserRouter, RouterProvider, Navigate } from "react-router-dom";
import { ProtectedRoute } from "../features/auth/ProtectedRoute";
import { useAuthStore } from "../store/authStore";
import LandingPage from "../features/landing/LandingPage";
import LoginPage from "../features/auth/LoginPage";
import ForgotPasswordPage from "../features/auth/ForgotPasswordPage";
import ResetPasswordPage from "../features/auth/ResetPasswordPage";
import FinancialDashboard from "../features/dashboard/FinancialDashboard";
import InvoiceList from "../features/invoicing/InvoiceList";
import ResidentList from "../features/residents/ResidentList";
import PaymentList from "../features/payments/PaymentList";
import ResidentFirstLoginPasswordPage from "../features/resident-portal/ResidentFirstLoginPasswordPage";
import ResidentPortal from "../features/resident-portal/ResidentPortal";
import MockPaymentScreen from "../features/mock-pay/MockPaymentScreen";
import VisitorEntryForm from "../features/visitor/VisitorEntryForm";
import AdminVisitorLogs from "../features/guardhouse/AdminVisitorLogs";
import GuardManagementList from "../features/guardhouse/GuardManagementList";
import AdminMaintenanceList from "../features/maintenance/AdminMaintenanceList";
import AdminPostsList from "../features/events/AdminPostsList";
import GuardKioskView from "../features/guardhouse/GuardKioskView";
import GuardLogsView from "../features/guardhouse/GuardLogsView";

function RootRoute() {
  const { session, profile } = useAuthStore();
  if (session && profile) {
    if (profile.role === "admin") return <Navigate to="/admin" replace />;
    if (profile.role === "guard") return <Navigate to="/guardhouse" replace />;
    if (profile.role === "resident") return <Navigate to="/portal" replace />;
  }
  return <LandingPage />;
}

const router = createBrowserRouter([
  { path: "/",       element: <RootRoute /> },
  { path: "/login",  element: <LoginPage /> },
  { path: "/signup", element: <Navigate to="/login" replace /> },
  { path: "/forgot-password", element: <ForgotPasswordPage /> },
  { path: "/reset-password",  element: <ResetPasswordPage /> },

  // Public mock payment portal (QR target — no auth required)
  { path: "/pay/:token", element: <MockPaymentScreen /> },

  // Public visitor check-in (QR target at the gate — no auth required)
  { path: "/visit/:token", element: <VisitorEntryForm /> },

  // Admin routes
  {
    path: "/admin",
    element: <ProtectedRoute requiredRole="admin"><FinancialDashboard /></ProtectedRoute>,
  },
  {
    path: "/admin/invoices",
    element: <ProtectedRoute requiredRole="admin"><InvoiceList /></ProtectedRoute>,
  },
  {
    path: "/admin/residents",
    element: <ProtectedRoute requiredRole="admin"><ResidentList /></ProtectedRoute>,
  },
  {
    path: "/admin/payments",
    element: <ProtectedRoute requiredRole="admin"><PaymentList /></ProtectedRoute>,
  },
  {
    path: "/admin/maintenance",
    element: <ProtectedRoute requiredRole="admin"><AdminMaintenanceList /></ProtectedRoute>,
  },
  {
    path: "/admin/events",
    element: <ProtectedRoute requiredRole="admin"><AdminPostsList /></ProtectedRoute>,
  },
  {
    path: "/admin/visitor-logs",
    element: <ProtectedRoute requiredRole="admin"><AdminVisitorLogs /></ProtectedRoute>,
  },
  {
    path: "/admin/guards",
    element: <ProtectedRoute requiredRole="admin"><GuardManagementList /></ProtectedRoute>,
  },

  // Guardhouse kiosk — guard-only, separate from admin shell
  {
    path: "/guardhouse",
    element: <ProtectedRoute requiredRole="guard"><GuardKioskView /></ProtectedRoute>,
  },
  {
    path: "/guardhouse/logs",
    element: <ProtectedRoute requiredRole="guard"><GuardLogsView /></ProtectedRoute>,
  },

  // Resident portal
  {
    path: "/portal/setup-password",
    element: (
      <ProtectedRoute requiredRole="resident" allowPasswordSetup>
        <ResidentFirstLoginPasswordPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/portal",
    element: <ProtectedRoute requiredRole="resident"><ResidentPortal /></ProtectedRoute>,
  },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
