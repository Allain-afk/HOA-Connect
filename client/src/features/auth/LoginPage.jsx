import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";
import { AuthLayout } from "../../components/public/AuthLayout";
import { Alert, Field, PasswordField, SubmitButton } from "../../components/public/fields";
import { focusRing } from "../../components/public/styles";
import { LegalFooter } from "./LegalFooter";

export default function LoginPage() {
  const navigate = useNavigate();
  const { fetchProfile, fetchResidentAccess, setSession } = useAuthStore();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: form.email,
        password: form.password,
      });
      if (authError) throw authError;
      setSession(data.session);
      const profile = await fetchProfile(data.user.id);
      
      toast.success("Welcome back!", {
        description: `Logged in as ${data.user.email}`,
      });

      if (profile?.role === "admin") navigate("/admin");
      else if (profile?.role === "guard") navigate("/guardhouse");
      else {
        const residentAccess = await fetchResidentAccess(data.user.id);
        if (residentAccess?.requires_password_change) {
          navigate("/portal/setup-password");
        } else {
          navigate("/portal");
        }
      }
    } catch (err) {
      const msg = err.message ?? "Login failed. Please try again.";
      setError(msg);
      toast.error("Login failed", { description: msg });
    } finally {
      setLoading(false);
    }
  };

  const errorProps = error ? { "aria-invalid": true, "aria-describedby": "login-error" } : {};

  return (
    <AuthLayout
      title="Welcome to your community"
      description="Sign in to your HOA workspace."
      back={{ to: "/", label: "Back to home" }}
      footer={<LegalFooter />}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <Field
          id="email"
          label="Email"
          type="email"
          placeholder="admin@myhoa.com"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
          autoComplete="email"
          {...errorProps}
        />

        <PasswordField
          id="password"
          label="Password"
          action={
            <Link
              to="/forgot-password"
              className={`rounded-sm text-sm font-medium text-primary-700 hover:underline ${focusRing}`}
            >
              Forgot password?
            </Link>
          }
          placeholder="••••••••"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          required
          autoComplete="current-password"
          {...errorProps}
        />

        {error && <Alert id="login-error">{error}</Alert>}

        <SubmitButton loading={loading}>Sign in</SubmitButton>
      </form>

      <p className="mt-6 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-600">
        Residents: your HOA administrator creates your portal account and shares your temporary credentials. Need access? Contact your HOA office.
      </p>
    </AuthLayout>
  );
}
