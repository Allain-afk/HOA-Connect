import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { AuthLayout } from "../../components/public/AuthLayout";
import { Alert, Field, SubmitButton } from "../../components/public/fields";
import { focusRing } from "../../components/public/styles";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { error: recoveryError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: new URL("/reset-password", window.location.origin).href,
      });
      if (recoveryError) throw recoveryError;
      setSent(true);
    } catch (err) {
      const msg = err.message ?? "Something went wrong. Please try again.";
      setError(msg);
      toast.error("Recovery request failed", { description: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot your password?"
      description="Enter your email and we’ll send you a one-time link to set a new password."
      back={{ to: "/login", label: "Back to sign in" }}
    >
      {sent ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800"
        >
          If an account exists for that email, a recovery link is on its way. Check your inbox and spam folder.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <Field
            id="email"
            label="Email"
            type="email"
            placeholder="you@myhoa.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            autoFocus
            {...(error ? { "aria-invalid": true, "aria-describedby": "forgot-error" } : {})}
          />

          {error && <Alert id="forgot-error">{error}</Alert>}

          <SubmitButton loading={loading}>Send recovery link</SubmitButton>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-slate-500">
        Remembered it?{" "}
        <Link to="/login" className={`rounded-sm font-medium text-primary-700 hover:underline ${focusRing}`}>
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
