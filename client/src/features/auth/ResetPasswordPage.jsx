import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Building2, ArrowLeft, Eye, EyeOff, ShieldCheck, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";
import { Button } from "../../components/ui/Button";
import { Input, Label, FormField } from "../../components/ui/Form";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  const [form, setForm] = useState({ password: "", confirm: "" });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    // Supabase turns the emailed one-time link into a session. Ask Auth who that is;
    // never trust an email address passed in route state or the URL.
    supabase.auth.getUser()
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

  const handleSubmit = async (e) => {
    e.preventDefault();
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

  return (
    <div className="min-h-screen flex items-center justify-center bg-background relative overflow-hidden p-6">
      {/* Decorative background */}
      <div
        className="absolute -top-32 -right-32 w-[500px] h-[500px] rounded-full opacity-30 blur-3xl"
        style={{ background: "radial-gradient(circle, #93c5fd 0%, transparent 70%)" }}
      />
      <div
        className="absolute -bottom-40 -left-40 w-[460px] h-[460px] rounded-full opacity-25 blur-3xl"
        style={{ background: "radial-gradient(circle, #818cf8 0%, transparent 70%)" }}
      />

      <div className="relative w-full max-w-md animate-fade-in">
        <Link
          to="/forgot-password"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Use a different email
        </Link>

        <div className="rounded-2xl bg-white border border-border shadow-xl p-8 sm:p-10">
          <div className="flex items-center gap-2.5 mb-7">
            <div className="h-9 w-9 rounded-lg bg-primary-600 flex items-center justify-center">
              <Building2 className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold text-foreground text-lg tracking-tight">HOA-Connect</span>
          </div>

          {checking ? (
            <p role="status" className="text-sm text-muted-foreground">Verifying your recovery link…</p>
          ) : success ? (
            <div className="text-center py-4">
              <div className="h-14 w-14 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center mx-auto mb-5">
                <CheckCircle2 className="h-7 w-7 text-emerald-600" />
              </div>
              <h1 className="text-xl font-semibold text-foreground tracking-tight">Password updated</h1>
              <p className="mt-2 text-sm text-muted-foreground">Redirecting you to sign in…</p>
            </div>
          ) : !user ? (
            <div className="space-y-5">
              <h1 className="text-2xl font-semibold text-foreground tracking-tight">Link not valid</h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                This recovery link is missing, expired, or already used. Request a new email to continue.
              </p>
              <Button type="button" className="w-full h-10 font-medium" onClick={() => navigate("/forgot-password")}>
                Request a recovery link
              </Button>
            </div>
          ) : (
            <>
              <div className="h-12 w-12 rounded-xl bg-primary-50 border border-primary-100 flex items-center justify-center mb-5">
                <ShieldCheck className="h-5 w-5 text-primary-600" />
              </div>

              <h1 className="text-2xl font-semibold text-foreground tracking-tight">Set a new password</h1>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                Resetting password for <strong className="text-foreground break-all">{user.email}</strong>.
              </p>

              <form onSubmit={handleSubmit} className="mt-7 space-y-5">
                <div className="space-y-1">
                  <Label className="mb-1.5">New password</Label>
                  <div className="relative">
                    <Input
                      type={showPw ? "text" : "password"}
                      placeholder="10 to 72 characters"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      required
                      autoComplete="new-password"
                      autoFocus
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors"
                    >
                      {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <FormField label="Confirm new password">
                  <Input
                    type="password"
                    placeholder="Repeat password"
                    value={form.confirm}
                    onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                    required
                    autoComplete="new-password"
                  />
                </FormField>

                {error && (
                  <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2.5 text-sm text-red-700 flex items-start gap-2">
                    <span className="shrink-0 mt-0.5">⚠️</span>
                    {error}
                  </div>
                )}

                <Button type="submit" className="w-full h-10 font-medium" isLoading={loading}>
                  Update password
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
