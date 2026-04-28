import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";
import { Button } from "../../components/ui/Button";
import { Input, Label, FormField } from "../../components/ui/Form";

/** Abstract floating blobs for the right panel */
function FloatingBg() {
  return (
    <div className="auth-particles-layer auth-particles-login absolute inset-0" aria-hidden>
      <div className="blob blob-1" style={{ top: -130, left: -140 }} />
      <div className="blob blob-2" style={{ bottom: -28, left: -52 }} />
      <div className="blob blob-3" style={{ top: -84, right: -72 }} />
      <div className="blob blob-4" style={{ top: "auto", left: "auto", right: "9%", bottom: "8%" }} />
      {/* Geometric rings */}
      <div className="absolute top-14 right-8 w-32 h-32 rounded-full border-2 border-white/10 animate-float-slow" />
      <div className="absolute bottom-14 left-8 w-20 h-20 rounded-full border border-white/8 animate-float" style={{ animationDelay: "1.5s" }} />
      <div className="absolute bottom-20 right-14 w-12 h-12 rounded-full border border-white/12 animate-float-reverse" style={{ animationDelay: "3s" }} />
      {/* Grid dots */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.04]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="dots" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.5" fill="white"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#dots)" />
      </svg>
    </div>
  );
}

export default function LoginPage() {
  const navigate = useNavigate();
  const { fetchProfile, fetchResidentAccess, setSession } = useAuthStore();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPw, setShowPw] = useState(false);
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
        <div className="flex-1 flex flex-col justify-center px-8 sm:px-12 lg:px-16">
          <div className="w-full max-w-[360px] mx-auto animate-fade-in">
            <div className="mb-8">
              <h1 className="text-2xl font-semibold text-foreground mb-1.5 tracking-tight">Welcome back</h1>
              <p className="text-sm text-muted-foreground">Sign in to your account</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <FormField label="Email">
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@myhoa.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                  autoComplete="email"
                />
              </FormField>

              <div className="space-y-1">
                <div className="flex items-center justify-between mb-1.5">
                  <Label className="mb-0">Password</Label>
                  <a href="#" className="hidden text-xs text-muted-foreground hover:text-primary transition-colors">
                    Forgot password?
                  </a>
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPw ? "text" : "password"}
                    placeholder="••••••••"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    required
                    className="pr-10"
                    autoComplete="current-password"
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

              {error && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2.5 text-sm text-red-700 flex items-start gap-2">
                  <span className="shrink-0 mt-0.5">⚠️</span>
                  {error}
                </div>
              )}

              <Button type="submit" className="w-full h-10 mt-2 font-medium" isLoading={loading}>
                Sign in
              </Button>
            </form>

            <p className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-sm text-slate-600">
              Resident access is created by your HOA admin. Contact the admin if you still need portal credentials.
            </p>

            {/* Demo box */}
            <div className="mt-8 p-4 rounded-xl bg-primary-50 border border-primary-100/50">
              <p className="text-xs font-semibold text-primary-700 mb-2">🔑 Demo credentials</p>
              <p className="text-xs text-primary-600 mb-1">Email: <span className="font-mono bg-white/50 px-1 py-0.5 rounded">admin@demo.com</span></p>
              <p className="text-xs text-primary-600">Password: <span className="font-mono bg-white/50 px-1 py-0.5 rounded">Demo1234!</span></p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-8 text-center text-[11px] text-muted-foreground/80 leading-relaxed max-w-sm mx-auto">
          By continuing, you agree to HOA-Connect's <a href="#" className="underline hover:text-foreground">Terms of Service</a> and <a href="#" className="underline hover:text-foreground">Privacy Policy</a>, and to receive periodic emails with updates.
        </div>
      </div>

      {/* ── Right panel – brand + floating bg ── */}
      <div className="hidden lg:flex flex-1 relative isolate overflow-hidden items-center justify-center p-12"
           style={{ background: "linear-gradient(160deg, #1e3a8a 0%, #1d4ed8 40%, #3b82f6 100%)" }}>
        <FloatingBg />
        
        {/* Testimonial */}
        <div className="relative z-20 max-w-lg">
          <div className="text-blue-300/30 text-[120px] font-serif leading-none absolute -top-12 -left-10 select-none">"</div>
          <h2 className="text-2xl lg:text-[28px] font-medium text-white mb-10 relative z-20 leading-[1.3] tracking-tight">
            Tried HOA-Connect for the first time yesterday. Amazing tool! We were able to get our resident database up in no time and generating invoices is super easy! 👏 Can't wait for online payments to arrive!
          </h2>
          <div className="flex items-center gap-3 relative z-20">
            <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-sm font-bold text-primary-700 shadow-lg">M</div>
            <div>
              <p className="text-sm font-semibold text-white">Maria Santos</p>
              <p className="text-xs text-blue-200 mt-0.5">Treasurer @ Villa Reyes HOA</p>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
