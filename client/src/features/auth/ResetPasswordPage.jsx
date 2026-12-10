import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { AuthLayout } from "../../components/public/AuthLayout";
import { Alert, PasswordField, SubmitButton } from "../../components/public/fields";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email;

  const [form, setForm] = useState({ password: "", confirm: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Opened directly, without an email from the previous step.
  if (!email) return <Navigate to="/forgot-password" replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (form.password !== form.confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const { error: rpcError } = await supabase.rpc("reset_password_for_email", {
        email_in: email,
        new_password: form.password,
      });
      if (rpcError) throw rpcError;
      setSuccess(true);
      toast.success("Password updated", { description: "You can sign in with your new password." });
      setTimeout(() => navigate("/login"), 1500);
    } catch (err) {
      const msg = err.message ?? "Could not reset password. Please try again.";
      setError(msg);
      toast.error("Reset failed", { description: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title={success ? "Password updated" : "Set a new password"}
      description={success ? "Redirecting you to sign in…" : `Resetting password for ${email}.`}
      back={{ to: "/forgot-password", label: "Use a different email" }}
    >
      {success ? (
        <CheckCircle2 className="h-10 w-10 text-teal-700" aria-hidden="true" />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <PasswordField
            id="new-password"
            label="New password"
            placeholder="Min. 8 characters"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
            autoComplete="new-password"
            autoFocus
          />
          <PasswordField
            id="confirm-password"
            label="Confirm new password"
            placeholder="Repeat password"
            value={form.confirm}
            onChange={(e) => setForm({ ...form, confirm: e.target.value })}
            required
            autoComplete="new-password"
          />
          {error && <Alert>{error}</Alert>}
          <SubmitButton loading={loading}>Update password</SubmitButton>
        </form>
      )}
    </AuthLayout>
  );
}
