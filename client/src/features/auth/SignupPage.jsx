import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import { AuthLayout } from "../../components/public/AuthLayout";
import { Alert, Field, PasswordField, SubmitButton } from "../../components/public/fields";
import { buttonStyles, focusRing } from "../../components/public/styles";
import { LegalFooter } from "./LegalFooter";

export default function SignupPage() {
  const [form, setForm] = useState({ fullName: "", email: "", password: "", confirmPassword: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirmPassword) { setError("Passwords do not match."); return; }
    if (form.password.length < 8)               { setError("Password must be at least 8 characters."); return; }
    setLoading(true);
    try {
      const { error: authError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: { data: { full_name: form.fullName } },
      });
      if (authError) throw authError;
      setSuccess(true);
    } catch (err) {
      setError(err.message ?? "Sign up failed.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <AuthLayout
        title="Check your email"
        description={
          <>
            We've sent a verification link to <strong className="break-all text-slate-900">{form.email}</strong>.
          </>
        }
      >
        <Link to="/login" className={buttonStyles({ variant: "secondary", block: true })}>
          Back to sign in
        </Link>
      </AuthLayout>
    );
  }

  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <AuthLayout
      title="Create your account"
      description="Set up your HOA-Connect admin account"
      footer={<LegalFooter />}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field id="fullName" label="Full name" type="text" placeholder="Juan dela Cruz" value={form.fullName} onChange={update("fullName")} required autoComplete="name" />
        <Field id="email" label="Email" type="email" placeholder="admin@myhoa.com" value={form.email} onChange={update("email")} required autoComplete="email" />
        <PasswordField id="password" label="Password" placeholder="Min. 8 characters" value={form.password} onChange={update("password")} required autoComplete="new-password" />
        <PasswordField id="confirmPassword" label="Confirm password" placeholder="Repeat password" value={form.confirmPassword} onChange={update("confirmPassword")} required autoComplete="new-password" />

        {error && <Alert>{error}</Alert>}

        <SubmitButton loading={loading}>{loading ? "Creating account…" : "Sign up"}</SubmitButton>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link to="/login" className={`rounded-sm font-medium text-primary-700 hover:underline ${focusRing}`}>
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
