import { createBrowserRouter, RouterProvider, Navigate } from "react-router-dom";
import { ProtectedRoute } from "../features/auth/ProtectedRoute";
import LoginPage from "../features/auth/LoginPage";
import FinancialDashboard from "../features/dashboard/FinancialDashboard";
import InvoiceList from "../features/invoicing/InvoiceList";
import ResidentList from "../features/residents/ResidentList";
import PaymentList from "../features/payments/PaymentList";
import ResidentFirstLoginPasswordPage from "../features/resident-portal/ResidentFirstLoginPasswordPage";
import ResidentPortal from "../features/resident-portal/ResidentPortal";
import MockPaymentScreen from "../features/mock-pay/MockPaymentScreen";
import VisitorEntryForm from "../features/visitor/VisitorEntryForm";
import VisitorPassesList from "../features/guardhouse/VisitorPassesList";
import AdminVisitorLogs from "../features/guardhouse/AdminVisitorLogs";
import GuardManagementList from "../features/guardhouse/GuardManagementList";
import GuardKioskView from "../features/guardhouse/GuardKioskView";

const router = createBrowserRouter([
  { path: "/",       element: <Navigate to="/login" replace /> },
  { path: "/login",  element: <LoginPage /> },
  { path: "/signup", element: <Navigate to="/login" replace /> },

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
    path: "/admin/visitor-passes",
    element: <ProtectedRoute requiredRole="admin"><VisitorPassesList /></ProtectedRoute>,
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
