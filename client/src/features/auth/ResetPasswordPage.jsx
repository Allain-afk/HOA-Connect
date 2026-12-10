import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";
import { AuthLayout } from "../../components/public/AuthLayout";
import { Alert, PasswordField, SubmitButton } from "../../components/public/fields";
import { buttonStyles } from "../../components/public/styles";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  const [form, setForm] = useState({ password: "", confirm: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    // Supabase turns the emailed one-time link into a session. Ask Auth who that is;
    // never trust an email address passed in route state or the URL.
    supabase.auth
      .getUser()
      .then(({ data, error: authError }) => {
        if (!active) return;
        setUser(authError ? null : data.user);
        setChecking(false);
        // Keep recovery tokens out of history and screenshots.
        window.history.replaceState(window.history.state, "", "/reset-password");
      })
      .catch(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{10,72}$/.test(form.password)) {
      setError("Use 10 to 72 characters with an uppercase letter, a lowercase letter, and a number.");
      return;
    }
    if (form.password !== form.confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password: form.password });
      if (updateError) throw updateError;
      // Sign out everywhere so sessions opened with the old password end.
      await useAuthStore.getState().logout();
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

  let title = "Set a new password";
  let description = user ? `Resetting password for ${user.email}.` : "Verifying your recovery link…";
  if (!checking && success) {
    title = "Password updated";
    description = "Redirecting you to sign in…";
  } else if (!checking && !user) {
    title = "Link not valid";
    description = "This recovery link is missing, expired, or already used. Request a new email to continue.";
  }

  return (
    <AuthLayout
      title={title}
      description={description}
      back={{ to: "/forgot-password", label: "Use a different email" }}
    >
      {checking ? (
        <p role="status" className="text-sm text-slate-500">
          Verifying your recovery link…
        </p>
      ) : success ? (
        <CheckCircle2 className="h-10 w-10 text-teal-700" aria-hidden="true" />
      ) : !user ? (
        <Link to="/forgot-password" className={buttonStyles({ block: true })}>
          Request a recovery link
        </Link>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <PasswordField
            id="new-password"
            label="New password"
            placeholder="10 to 72 characters"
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
