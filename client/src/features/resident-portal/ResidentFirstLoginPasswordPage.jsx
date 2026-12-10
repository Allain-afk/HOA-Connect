import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthLayout } from "../../components/public/AuthLayout";
import { Alert, PasswordField, SubmitButton } from "../../components/public/fields";
import { buttonStyles } from "../../components/public/styles";
import { invokeSupabaseFunction, supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";

function validatePassword(password) {
  if (password.length < 10 || password.length > 72) {
    return "Password must be between 10 and 72 characters.";
  }

  if (!/[A-Z]/.test(password)) {
    return "Password must include at least one uppercase letter.";
  }

  if (!/[a-z]/.test(password)) {
    return "Password must include at least one lowercase letter.";
  }

  if (!/\d/.test(password)) {
    return "Password must include at least one number.";
  }

  return "";
}

export default function ResidentFirstLoginPasswordPage() {
  const navigate = useNavigate();
  const { session, profile, fetchResidentAccess, logout } = useAuthStore();
  const [form, setForm] = useState({ password: "", confirmPassword: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const passwordError = useMemo(() => validatePassword(form.password), [form.password]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const validationMessage = validatePassword(form.password);
    if (validationMessage) {
      setError(validationMessage);
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Password confirmation does not match.");
      return;
    }

    setSubmitting(true);

    try {
      await invokeSupabaseFunction("resident-complete-first-login", {
        new_password: form.password,
      });

      // Changing the password ends the old session's refresh token, which would
      // sign the resident out within the hour. Start a fresh one now.
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: session.user.email,
        password: form.password.trim(),
      });
      if (signInError) {
        await logout();
        navigate("/login", { replace: true });
        return;
      }

      if (profile?.id) {
        await fetchResidentAccess(profile.id);
      }

      navigate("/portal", { replace: true });
    } catch (submitError) {
      setError(submitError.message ?? "Could not complete account setup.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Set your permanent password"
      description="For security, update the one-time password before accessing your resident dashboard."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <PasswordField
          label="New password"
          value={form.password}
          onChange={(event) => setForm({ ...form, password: event.target.value })}
          placeholder="At least 10 characters"
          hint="10–72 characters with uppercase, lowercase, and a number."
          autoComplete="new-password"
          required
        />

        <PasswordField
          label="Confirm new password"
          value={form.confirmPassword}
          onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })}
          placeholder="Retype your new password"
          autoComplete="new-password"
          required
        />

        {passwordError && form.password.length > 0 && <Alert tone="warning">{passwordError}</Alert>}

        {error && <Alert>{error}</Alert>}

        <div className="space-y-3">
          <SubmitButton loading={submitting}>
            {submitting ? "Updating..." : "Save Password and Continue"}
          </SubmitButton>
          <button type="button" onClick={logout} className={buttonStyles({ variant: "secondary", block: true })}>
            Sign out
          </button>
        </div>
      </form>
    </AuthLayout>
  );
}
