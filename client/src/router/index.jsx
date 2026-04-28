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

const router = createBrowserRouter([
  { path: "/",       element: <Navigate to="/login" replace /> },
  { path: "/login",  element: <LoginPage /> },
  { path: "/signup", element: <Navigate to="/login" replace /> },

  // Public mock payment portal (QR target — no auth required)
  { path: "/pay/:token", element: <MockPaymentScreen /> },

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
