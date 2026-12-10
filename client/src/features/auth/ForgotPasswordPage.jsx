import { useState } from "react";
import { Link } from "react-router-dom";
import { Building2, ArrowLeft, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { Button } from "../../components/ui/Button";
import { Input, FormField } from "../../components/ui/Form";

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
          to="/login"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to sign in
        </Link>

        <div className="rounded-2xl bg-white border border-border shadow-xl p-8 sm:p-10">
          <div className="flex items-center gap-2.5 mb-7">
            <div className="h-9 w-9 rounded-lg bg-primary-600 flex items-center justify-center">
              <Building2 className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold text-foreground text-lg tracking-tight">HOA-Connect</span>
          </div>

          <div className="h-12 w-12 rounded-xl bg-primary-50 border border-primary-100 flex items-center justify-center mb-5">
            <KeyRound className="h-5 w-5 text-primary-600" />
          </div>

          <h1 className="text-2xl font-semibold text-foreground tracking-tight">Forgot your password?</h1>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            Enter your email and we'll send you a one-time link to set a new password.
          </p>

          {sent ? (
            <div role="status" className="mt-7 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2.5 text-sm text-emerald-800">
              If an account exists for that email, a recovery link is on its way. Check your inbox and spam folder.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              <FormField label="Email">
                <Input
                  id="email"
                  type="email"
                  placeholder="you@myhoa.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  autoFocus
                />
              </FormField>

              {error && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2.5 text-sm text-red-700 flex items-start gap-2">
                  <span className="shrink-0 mt-0.5">⚠️</span>
                  {error}
                </div>
              )}

              <Button type="submit" className="w-full h-10 font-medium" isLoading={loading}>
                Send recovery link
              </Button>
            </form>
          )}

          <p className="mt-6 text-center text-xs text-muted-foreground">
            Remembered it?{" "}
            <Link to="/login" className="text-primary-600 font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
