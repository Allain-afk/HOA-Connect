import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Building2, Eye, EyeOff, Loader2, CheckCircle2 } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { Button } from "../../components/ui/Button";
import { Input, Label, FormField } from "../../components/ui/Form";

function FloatingBg() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
      <div className="blob blob-1" style={{ width: 280, height: 280, top: -40, left: -80 }} />
      <div className="blob blob-3" style={{ width: 220, height: 220, bottom: 80, right: -50 }} />
      <div className="blob blob-2" style={{ width: 160, height: 160, top: "55%", left: "55%" }} />
      <div className="absolute top-1/3 left-8 w-28 h-28 rounded-full border-2 border-white/10 animate-float-slow" />
      <div className="absolute bottom-32 right-12 w-16 h-16 rounded-full border border-white/8 animate-float" style={{animationDelay:"2s"}} />
      <svg className="absolute inset-0 w-full h-full opacity-[0.04]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="dots2" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.5" fill="white"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#dots2)" />
      </svg>
    </div>
  );
}

const BENEFITS = [
  "Automated monthly invoicing",
  "Real-time reconciliation",
  "Resident payment portal",
  "Financial dashboard & reports",
];

export default function SignupPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: "", email: "", password: "", confirmPassword: "" });
  const [showPw, setShowPw] = useState(false);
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
      <div className="min-h-screen flex items-center justify-center p-6 bg-white">
        <div className="text-center max-w-sm animate-fade-in shadow-xl rounded-2xl p-8 border border-border">
          <div className="h-16 w-16 rounded-full bg-primary-50 border flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="h-8 w-8 text-primary-600" />
          </div>
          <h2 className="text-xl font-bold mb-2">Check your email</h2>
          <p className="text-sm text-muted-foreground mb-8">
            We've sent a verification link to <strong className="text-foreground">{form.email}</strong>.
          </p>
          <Link to="/login">
            <Button variant="outline" className="w-full">Back to sign in</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-background">
      
      {/* ── Left panel – form ── */}
      <div className="w-full lg:w-[480px] xl:w-[540px] flex flex-col bg-white shrink-0 border-r border-border relative z-10">
        
        {/* Header / Logo */}
        <div className="p-8">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-primary-600 flex items-center justify-center">
              <Building2 className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold text-foreground text-lg tracking-tight">HOA-Connect</span>
          </div>
        </div>

        {/* Form Container */}
        <div className="flex-1 flex flex-col justify-center px-8 sm:px-12 lg:px-16 py-8">
          <div className="w-full max-w-[360px] mx-auto animate-fade-in">
            <div className="mb-8">
              <h1 className="text-2xl font-semibold text-foreground mb-1.5 tracking-tight">Create your account</h1>
              <p className="text-sm text-muted-foreground">Set up your HOA-Connect admin account</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField label="Full name">
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Juan dela Cruz"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  required
                />
              </FormField>
              
              <FormField label="Email">
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@myhoa.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </FormField>

              <div className="space-y-1">
                <Label className="mb-0">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPw ? "text" : "password"}
                    placeholder="Min. 8 characters"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    required
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <FormField label="Confirm password">
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="Repeat password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  required
                />
              </FormField>

              {error && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2.5 text-sm text-red-700 flex items-start gap-2">
                  <span className="shrink-0 mt-0.5">⚠️</span>
                  {error}
                </div>
              )}

              <Button type="submit" className="w-full h-10 mt-3 font-medium" disabled={loading}>
                {loading ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Creating account…</>
                ) : (
                  <><span>Sign up</span></>
                )}
              </Button>
            </form>

            <p className="text-center text-sm text-muted-foreground mt-8">
              Already have an account?{" "}
              <Link to="/login" className="text-foreground font-semibold hover:underline underline-offset-4">
                Sign in
              </Link>
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-8 text-center text-[11px] text-muted-foreground/80 leading-relaxed max-w-sm mx-auto">
          By continuing, you agree to HOA-Connect's <a href="#" className="underline hover:text-foreground">Terms of Service</a> and <a href="#" className="underline hover:text-foreground">Privacy Policy</a>, and to receive periodic emails with updates.
        </div>
      </div>

      {/* ── Right panel – brand + floating bg ── */}
      <div className="hidden lg:flex flex-1 relative overflow-hidden items-center justify-center p-12"
           style={{ background: "linear-gradient(160deg, #1e3a8a 0%, #1d4ed8 40%, #3b82f6 100%)" }}>
        <FloatingBg />
        
        {/* Testimonial / Features */}
        <div className="relative z-10 max-w-lg">
          <div className="text-blue-300/30 text-[120px] font-serif leading-none absolute -top-12 -left-10 select-none">"</div>
          <h2 className="text-2xl lg:text-[28px] font-medium text-white mb-8 relative z-10 leading-[1.3] tracking-tight">
            Smarter HOA management starts here. Everything you need to automate finances and keep residents happy.
          </h2>
          <ul className="space-y-4 relative z-10 pl-2">
            {BENEFITS.map((b) => (
              <li key={b} className="flex items-center gap-3.5 text-blue-50 text-[15px]">
                <div className="h-6 w-6 rounded-full bg-white/20 flex items-center justify-center shrink-0 border border-white/20 shadow-sm backdrop-blur-sm">
                  <CheckCircle2 className="h-3.5 w-3.5 text-white" />
                </div>
                {b}
              </li>
            ))}
          </ul>
        </div>
      </div>

    </div>
  );
}
