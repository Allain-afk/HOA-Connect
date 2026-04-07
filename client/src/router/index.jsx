import { createBrowserRouter, RouterProvider, Navigate } from "react-router-dom";
import { ProtectedRoute } from "../features/auth/ProtectedRoute";
import LoginPage from "../features/auth/LoginPage";
import SignupPage from "../features/auth/SignupPage";
import FinancialDashboard from "../features/dashboard/FinancialDashboard";
import InvoiceList from "../features/invoicing/InvoiceList";
import ResidentList from "../features/residents/ResidentList";
import PaymentList from "../features/payments/PaymentList";
import ResidentPortal from "../features/resident-portal/ResidentPortal";

const router = createBrowserRouter([
  { path: "/",       element: <Navigate to="/login" replace /> },
  { path: "/login",  element: <LoginPage /> },
  { path: "/signup", element: <SignupPage /> },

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
    path: "/portal",
    element: <ProtectedRoute requiredRole="resident"><ResidentPortal /></ProtectedRoute>,
  },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
