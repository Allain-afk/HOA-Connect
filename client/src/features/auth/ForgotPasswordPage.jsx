import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { AuthLayout } from "../../components/public/AuthLayout";
import { Alert, Field, SubmitButton } from "../../components/public/fields";
import { focusRing } from "../../components/public/styles";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data, error: rpcError } = await supabase.rpc("email_exists", {
        email_in: email.trim(),
      });
      if (rpcError) throw rpcError;
      if (!data) {
        setError("No account found with that email.");
        return;
      }
      navigate("/reset-password", { state: { email: email.trim() } });
    } catch (err) {
      const msg = err.message ?? "Something went wrong. Please try again.";
      setError(msg);
      toast.error("Lookup failed", { description: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot your password?"
      description="Enter your email and we’ll take you to a screen where you can set a new password."
      back={{ to: "/login", label: "Back to sign in" }}
    >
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

        <SubmitButton loading={loading}>Continue</SubmitButton>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Remembered it?{" "}
        <Link to="/login" className={`rounded-sm font-medium text-primary-700 hover:underline ${focusRing}`}>
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
