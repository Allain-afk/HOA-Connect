import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  Receipt,
  CreditCard,
  Users,
  QrCode,
  Shield,
  BarChart3,
  CheckCircle2,
  ArrowRight,
  ChevronDown,
  Menu,
  X,
  Quote,
  Star,
  BadgeCheck,
} from "lucide-react";
import { Button } from "../../components/ui/Button";
import { LegalFooter } from "../auth/LegalFooter";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1516156008625-3a9d6067fab5?w=1600&q=80&auto=format&fit=crop";

const FEATURES = [
  {
    icon: Receipt,
    title: "Automated invoicing",
    desc: "Generate monthly dues invoices for every unit in seconds. Set recurring schedules and let the system handle the rest.",
  },
  {
    icon: CreditCard,
    title: "Online payments",
    desc: "Residents pay through a secure portal. Reconciliation happens automatically — no more chasing receipts.",
  },
  {
    icon: Users,
    title: "Resident portal",
    desc: "Each homeowner gets their own login to view balances, settle dues, and access community announcements.",
  },
  {
    icon: QrCode,
    title: "Visitor passes with QR",
    desc: "Issue gate passes with scannable QR codes. Guests check in at the gate without paper logbooks.",
  },
  {
    icon: Shield,
    title: "Guardhouse kiosk",
    desc: "A dedicated guard interface for visitor check-ins, real-time entry logs, and resident lookup.",
  },
  {
    icon: BarChart3,
    title: "Financial dashboard",
    desc: "See collections, outstanding balances, and trends at a glance. Make data-driven decisions for your HOA.",
  },
];

const STEPS = [
  {
    n: "01",
    title: "Set up your HOA",
    desc: "Add your community details, units, and homeowner roster in minutes. Import from spreadsheets or enter manually.",
  },
  {
    n: "02",
    title: "Invite residents",
    desc: "Send portal invites to homeowners. They set their own passwords and start seeing their dues right away.",
  },
  {
    n: "03",
    title: "Collect & track",
    desc: "Issue invoices, accept payments online, and watch reconciliations happen automatically. Reports are always one click away.",
  },
];

const PRICING = [
  {
    name: "Starter",
    price: "₱0",
    period: "free during pilot",
    desc: "Perfect for small HOAs getting started.",
    features: [
      "Up to 50 units",
      "Automated invoicing",
      "Resident portal",
      "Email support",
    ],
    cta: "Get started",
    highlighted: false,
  },
  {
    name: "Growth",
    price: "₱2,499",
    period: "per month",
    desc: "For growing communities with active operations.",
    features: [
      "Up to 250 units",
      "Online payments + reconciliation",
      "Visitor management with QR",
      "Guardhouse kiosk",
      "Priority support",
    ],
    cta: "Start free trial",
    highlighted: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "tailored to your HOA",
    desc: "For large estates and multi-village associations.",
    features: [
      "Unlimited units",
      "Multiple HOAs / villages",
      "Custom integrations",
      "Dedicated success manager",
      "SLA guarantees",
    ],
    cta: "Contact sales",
    highlighted: false,
  },
];

const TESTIMONIALS = [
  {
    quote:
      "Tried HOA-Connect for the first time yesterday. Amazing tool! We were able to get our resident database up in no time and generating invoices is super easy! Can't wait for online payments to arrive!",
    name: "Maria Santos",
    role: "Treasurer @ Villa Reyes HOA",
    initial: "M",
    gradient: "linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)",
  },
  {
    quote:
      "Setting up our 200-unit subdivision took less than a morning. Our board members didn't believe it was the same finance system we'd been complaining about for years.",
    name: "Hanz Christian Angelo Magbal",
    role: "HOA President @ Greenfields Subdivision",
    initial: "H",
    gradient: "linear-gradient(135deg, #6366f1 0%, #818cf8 100%)",
  },
  {
    quote:
      "Reconciliation used to eat up two days every month. Now it's automatic — I just open the dashboard and see what's been paid. Honestly the best investment we've made all year.",
    name: "Xherdone Erivera",
    role: "Property Manager @ Eastwood Heights",
    initial: "X",
    gradient: "linear-gradient(135deg, #0891b2 0%, #06b6d4 100%)",
  },
  {
    quote:
      "Visitor passes with QR codes completely replaced our paper logbook. The guards love the kiosk and the homeowners love that their guests aren't waiting at the gate anymore.",
    name: "Jethro Galos",
    role: "Security Officer @ Camella Homes",
    initial: "J",
    gradient: "linear-gradient(135deg, #059669 0%, #10b981 100%)",
  },
  {
    quote:
      "I'm a one-person admin team and HOA-Connect made me feel like I had a department behind me. Billing day used to be brutal — now it's a 10-minute task.",
    name: "Peter Parker",
    role: "HOA Admin @ Forbes Park Village",
    initial: "P",
    gradient: "linear-gradient(135deg, #dc2626 0%, #ef4444 100%)",
  },
  {
    quote:
      "The resident portal got compliments from our most demanding homeowners. That has literally never happened in 14 years of running this estate.",
    name: "Tony Stark",
    role: "Estate Manager @ Stark Estates",
    initial: "T",
    gradient: "linear-gradient(135deg, #b45309 0%, #f59e0b 100%)",
  },
];

const FAQS = [
  {
    q: "Who owns the data we put into HOA-Connect?",
    a: "Your HOA does. We process the data on your behalf to operate the platform — we never sell it, and you can export it at any time.",
  },
  {
    q: "How long does onboarding take?",
    a: "Most HOAs are live within an afternoon. Bring your unit roster and we'll help you import it; portal invites can be sent the same day.",
  },
  {
    q: "How are payments processed?",
    a: "Payments are handled through licensed local payment processors. Funds settle directly to your HOA's account; HOA-Connect never holds your money.",
  },
  {
    q: "Is our data secure?",
    a: "Yes. We use industry-standard encryption in transit, role-based access controls, and row-level security so admins, guards, and residents only see what they should.",
  },
  {
    q: "Do residents need to install an app?",
    a: "No. The resident portal is web-based and works on any modern browser, including phones. No app store, no downloads.",
  },
  {
    q: "Can guards use it without a desktop?",
    a: "Yes. The guardhouse kiosk runs in any browser and works well on tablets — perfect for the gate.",
  },
];

function LandingNav() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    { href: "#features", label: "Features" },
    { href: "#how", label: "How it works" },
    { href: "#pricing", label: "Pricing" },
    { href: "#faq", label: "FAQ" },
  ];

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-all duration-200 ${
        scrolled
          ? "bg-white/85 backdrop-blur-md border-b border-border shadow-sm"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 h-16 flex items-center justify-between">
        <a href="#top" className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-primary-600 flex items-center justify-center">
            <Building2 className="h-4 w-4 text-white" />
          </div>
          <span className="font-bold text-foreground text-lg tracking-tight">HOA-Connect</span>
        </a>

        <nav className="hidden md:flex items-center gap-8">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2">
          <Link to="/login">
            <Button variant="ghost" size="sm">Sign in</Button>
          </Link>
          <Link to="/signup">
            <Button size="sm">Get started</Button>
          </Link>
        </div>

        <button
          type="button"
          className="md:hidden p-2 -mr-2 text-foreground"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-border bg-white">
          <div className="px-6 py-4 flex flex-col gap-1">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setMobileOpen(false)}
                className="py-2.5 text-sm text-foreground hover:text-primary-600"
              >
                {l.label}
              </a>
            ))}
            <div className="flex gap-2 pt-3 border-t border-border mt-2">
              <Link to="/login" className="flex-1">
                <Button variant="outline" className="w-full">Sign in</Button>
              </Link>
              <Link to="/signup" className="flex-1">
                <Button className="w-full">Get started</Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

function Hero() {
  return (
    <section id="top" className="relative pt-32 pb-24 lg:pt-40 lg:pb-32 overflow-hidden">
      {/* Base gradient wash */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-primary-50/50 via-white to-white" />

      {/* Subtle dot grid */}
      <div className="absolute inset-0 -z-10 opacity-60" aria-hidden>
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="heroDots" x="0" y="0" width="28" height="28" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="1" fill="rgb(37 99 235 / 0.08)" />
            </pattern>
            <radialGradient id="dotMask" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="white" stopOpacity="1" />
              <stop offset="100%" stopColor="white" stopOpacity="0" />
            </radialGradient>
            <mask id="dotsMask">
              <rect width="100%" height="100%" fill="url(#dotMask)" />
            </mask>
          </defs>
          <rect width="100%" height="100%" fill="url(#heroDots)" mask="url(#dotsMask)" />
        </svg>
      </div>

      {/* Animated gradient orbs */}
      <div
        className="absolute -top-24 -right-32 w-[520px] h-[520px] rounded-full opacity-50 blur-3xl -z-10 animate-float-slow"
        style={{ background: "radial-gradient(circle, #93c5fd 0%, transparent 70%)" }}
      />
      <div
        className="absolute top-40 -left-32 w-[420px] h-[420px] rounded-full opacity-40 blur-3xl -z-10 animate-float"
        style={{ background: "radial-gradient(circle, #818cf8 0%, transparent 70%)" }}
      />
      <div
        className="absolute -bottom-20 left-1/4 w-[340px] h-[340px] rounded-full opacity-30 blur-3xl -z-10 animate-float-reverse"
        style={{ background: "radial-gradient(circle, #60a5fa 0%, transparent 70%)" }}
      />

      {/* Decorative geometric shapes */}
      {/* Rotated gradient square */}
      <div
        className="hidden md:block absolute top-28 right-[8%] w-14 h-14 rounded-xl rotate-12 -z-10 animate-float-slow shadow-xl"
        style={{ background: "linear-gradient(135deg, #6366f1 0%, #3b82f6 100%)", opacity: 0.85 }}
        aria-hidden
      />
      {/* Smaller cyan square */}
      <div
        className="hidden lg:block absolute top-[58%] right-[3%] w-8 h-8 rounded-lg -rotate-12 -z-10 animate-float opacity-70"
        style={{ background: "linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)" }}
        aria-hidden
      />
      {/* Concentric ring outlines (bottom-left) */}
      <div
        className="hidden md:block absolute bottom-32 left-[6%] w-32 h-32 rounded-full border-2 border-primary-200/60 -z-10"
        aria-hidden
      />
      <div
        className="hidden md:block absolute bottom-[152px] left-[calc(6%+24px)] w-20 h-20 rounded-full border border-primary-300/50 -z-10"
        aria-hidden
      />
      {/* Slowly rotating dotted ring */}
      <div
        className="hidden lg:block absolute top-44 left-[42%] w-24 h-24 -z-10 animate-spin-slow opacity-60"
        aria-hidden
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <circle
            cx="50"
            cy="50"
            r="46"
            fill="none"
            stroke="rgb(99 102 241)"
            strokeWidth="1.5"
            strokeDasharray="2 6"
          />
        </svg>
      </div>
      {/* Plus sign */}
      <div
        className="hidden md:block absolute top-[34%] left-[3%] -z-10 opacity-50"
        aria-hidden
      >
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
          <path d="M16 4v24M4 16h24" stroke="rgb(99 102 241)" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
      {/* Dot triad */}
      <div className="hidden lg:flex absolute top-36 right-[28%] -z-10 gap-1.5 opacity-50" aria-hidden>
        <div className="h-1.5 w-1.5 rounded-full bg-primary-500" />
        <div className="h-1.5 w-1.5 rounded-full bg-primary-500" />
        <div className="h-1.5 w-1.5 rounded-full bg-primary-500" />
      </div>

      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
        <div className="animate-fade-in">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary-200/80 bg-white/80 backdrop-blur-sm px-3.5 py-1.5 text-xs font-medium text-primary-700 mb-7 shadow-sm">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-primary-400 opacity-75 animate-ping" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary-600" />
            </span>
            Now in pilot with Philippine HOAs
          </div>
          <h1 className="text-[40px] sm:text-5xl lg:text-[64px] font-bold text-foreground tracking-tight leading-[1.05]">
            Smarter HOA management,
            <span className="inline-block bg-gradient-to-r from-primary-700 via-primary-500 to-indigo-500 bg-clip-text text-transparent pb-2">
              from billing to the gate.
            </span>
          </h1>
          <p className="mt-6 text-lg text-muted-foreground leading-relaxed max-w-xl">
            HOA-Connect handles dues, online payments, resident communications, and visitor passes —
            so your board can focus on the community, not the spreadsheets.
          </p>
          <div className="mt-9 flex flex-col sm:flex-row gap-3">
            <Link to="/signup">
              <Button size="lg" className="w-full sm:w-auto group">
                Get started free
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Button>
            </Link>
            <Link to="/login">
              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                Sign in
              </Button>
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-primary-600" />
              No credit card required
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-primary-600" />
              Live in an afternoon
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-primary-600" />
              Cancel anytime
            </div>
          </div>
        </div>

        <div className="relative">
          {/* Glow ring behind image */}
          <div
            className="absolute -inset-6 rounded-3xl blur-2xl -z-10 opacity-60"
            style={{ background: "linear-gradient(135deg, rgba(147,197,253,0.6), rgba(165,180,252,0.4), rgba(147,197,253,0.6))" }}
          />

          <div className="relative aspect-[4/3] rounded-2xl overflow-hidden shadow-2xl ring-1 ring-primary-100/80 border border-white/60">
            <img
              src={HERO_IMAGE}
              alt="Aerial view of a residential community"
              className="w-full h-full object-cover"
              loading="eager"
              fetchpriority="high"
            />
            <div className="absolute inset-0 bg-gradient-to-tr from-primary-900/35 via-transparent to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-primary-900/30 to-transparent" />
          </div>

          {/* Floating stat card */}
          <div className="absolute -bottom-7 -left-4 sm:-left-7 bg-white/95 backdrop-blur-md rounded-xl shadow-2xl border border-white/80 ring-1 ring-primary-100/50 p-4 w-64 hidden sm:block animate-float-slow">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-primary-500 to-blue-600 flex items-center justify-center shrink-0 shadow-md">
                <BarChart3 className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Collected this month</p>
                <p className="text-lg font-bold text-foreground tracking-tight">₱248,500</p>
              </div>
            </div>
            <div className="mt-3 h-1.5 rounded-full bg-primary-50 overflow-hidden">
              <div className="h-full w-[78%] bg-gradient-to-r from-primary-500 via-blue-500 to-indigo-500 rounded-full" />
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">78% of expected dues</p>
          </div>

          {/* Floating notification card */}
          <div className="absolute -top-5 -right-3 sm:-right-5 bg-white/95 backdrop-blur-md rounded-xl shadow-2xl border border-white/80 ring-1 ring-primary-100/50 p-3 w-56 hidden sm:flex items-center gap-3 animate-float">
            <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shrink-0 shadow-md">
              <CheckCircle2 className="h-5 w-5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground truncate">Payment received</p>
              <p className="text-[11px] text-muted-foreground truncate">Block 4, Lot 12 · ₱3,500</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function TrustStrip() {
  const stats = [
    { value: "1,200+", label: "Units managed" },
    { value: "₱4.2M+", label: "Dues collected" },
    { value: "99.9%", label: "Uptime" },
    { value: "< 1 day", label: "To go live" },
  ];
  return (
    <section className="border-y border-border bg-slate-50/50">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 py-10 grid grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((s) => (
          <div key={s.label} className="text-center">
            <p className="text-2xl lg:text-3xl font-bold text-foreground tracking-tight">{s.value}</p>
            <p className="mt-1 text-xs text-muted-foreground uppercase tracking-wide">{s.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Features() {
  return (
    <section id="features" className="py-20 lg:py-28 scroll-mt-20">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="max-w-2xl mx-auto text-center mb-14">
          <p className="text-sm font-semibold text-primary-600 mb-3 tracking-wide uppercase">Features</p>
          <h2 className="text-3xl lg:text-4xl font-bold text-foreground tracking-tight">
            Everything your HOA needs, in one place
          </h2>
          <p className="mt-4 text-muted-foreground">
            From the first invoice to the last visitor pass of the night — HOA-Connect ties the whole
            community together.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="group rounded-xl border border-border bg-white p-6 hover:border-primary-200 hover:shadow-lg transition-all duration-200"
            >
              <div className="h-11 w-11 rounded-lg bg-primary-50 border border-primary-100 flex items-center justify-center mb-5 group-hover:bg-primary-100 transition-colors">
                <f.icon className="h-5 w-5 text-primary-600" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section id="how" className="relative py-20 lg:py-28 bg-slate-50/50 border-y border-border scroll-mt-20 overflow-hidden">
      {/* Subtle dot grid background */}
      <div className="absolute inset-0 -z-10 opacity-[0.5]" aria-hidden>
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="howDots" x="0" y="0" width="32" height="32" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="1" fill="rgb(37 99 235 / 0.10)" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#howDots)" />
        </svg>
      </div>

      {/* Large soft blob - left side */}
      <div
        className="absolute -left-40 top-1/2 -translate-y-1/2 w-[420px] h-[420px] rounded-full opacity-25 blur-3xl -z-10"
        style={{ background: "radial-gradient(circle, #818cf8 0%, transparent 70%)" }}
        aria-hidden
      />
      {/* Right blob */}
      <div
        className="absolute -right-32 top-20 w-[360px] h-[360px] rounded-full opacity-20 blur-3xl -z-10"
        style={{ background: "radial-gradient(circle, #60a5fa 0%, transparent 70%)" }}
        aria-hidden
      />

      {/* Decorative spinning dashed ring (top-right) */}
      <div
        className="hidden lg:block absolute top-12 right-12 w-28 h-28 -z-10 animate-spin-slow opacity-40"
        aria-hidden
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <circle cx="50" cy="50" r="46" fill="none" stroke="rgb(37 99 235)" strokeWidth="1.5" strokeDasharray="3 7" />
        </svg>
      </div>

      {/* Rotated square accent (bottom-left) */}
      <div
        className="hidden md:block absolute bottom-16 left-12 w-12 h-12 rounded-xl rotate-[18deg] -z-10 opacity-70 animate-float"
        style={{ background: "linear-gradient(135deg, #6366f1 0%, #3b82f6 100%)" }}
        aria-hidden
      />

      <div className="relative max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="max-w-2xl mx-auto text-center mb-14">
          <p className="text-sm font-semibold text-primary-600 mb-3 tracking-wide uppercase">How it works</p>
          <h2 className="text-3xl lg:text-4xl font-bold text-foreground tracking-tight">
            Three steps to a happier HOA
          </h2>
        </div>

        {/* Dashed curve connecting steps (desktop only) */}
        <div className="hidden md:block absolute inset-x-0 top-[58%] -z-10 pointer-events-none" aria-hidden>
          <svg className="w-full h-12" viewBox="0 0 1200 48" preserveAspectRatio="none" fill="none">
            <path
              d="M 100 24 Q 350 -8, 600 24 T 1100 24"
              stroke="rgb(99 102 241)"
              strokeWidth="2"
              strokeDasharray="4 6"
              strokeLinecap="round"
              opacity="0.35"
            />
          </svg>
        </div>

        <div className="grid md:grid-cols-3 gap-6 lg:gap-8 relative">
          {STEPS.map((s) => (
            <div key={s.n} className="relative">
              <div className="relative rounded-2xl bg-white border border-border p-6 h-full overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                {/* Tiny gradient square in corner */}
                <div
                  className="absolute -top-4 -right-4 w-16 h-16 rounded-2xl rotate-12 opacity-10"
                  style={{ background: "linear-gradient(135deg, #2563eb, #6366f1)" }}
                  aria-hidden
                />
                <div className="relative flex items-baseline gap-3 mb-3">
                  <span className="text-3xl font-bold bg-gradient-to-br from-primary-500 to-blue-600 bg-clip-text text-transparent">
                    {s.n}
                  </span>
                  <h3 className="font-semibold text-foreground">{s.title}</h3>
                </div>
                <p className="relative text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function TestimonialCard({ t }) {
  return (
    <figure
      className="relative w-[320px] sm:w-[400px] shrink-0 rounded-2xl bg-gradient-to-br from-white to-slate-50/70 p-7 border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(37,99,235,0.08),0_2px_6px_-2px_rgba(0,0,0,0.04)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_36px_-8px_rgba(37,99,235,0.18),0_4px_12px_-4px_rgba(0,0,0,0.06)]"
    >
      {/* Decorative quote glyph */}
      <Quote
        className="absolute top-5 right-5 h-9 w-9 text-primary-100"
        fill="currentColor"
        strokeWidth={0}
        aria-hidden
      />

      {/* Star rating */}
      <div className="flex items-center gap-0.5 mb-4 relative">
        {[...Array(5)].map((_, i) => (
          <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" strokeWidth={0} />
        ))}
      </div>

      <blockquote className="relative text-[15px] text-foreground leading-relaxed font-medium">
        {t.quote}
      </blockquote>

      <figcaption className="relative mt-6 pt-5 border-t border-slate-100 flex items-center gap-3">
        <div className="relative shrink-0">
          <div
            className="h-11 w-11 rounded-full flex items-center justify-center text-sm font-bold text-white shadow-lg ring-2 ring-white"
            style={{ background: t.gradient }}
          >
            {t.initial}
          </div>
          <BadgeCheck
            className="absolute -bottom-0.5 -right-0.5 h-4 w-4 text-primary-500 fill-white"
            strokeWidth={2.5}
            aria-label="Verified customer"
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground truncate">{t.name}</p>
          <p className="text-xs text-muted-foreground mt-0.5 truncate">{t.role}</p>
        </div>
      </figcaption>
    </figure>
  );
}

function Testimonials() {
  // Render the list twice so the translateX(-50%) loop stays seamless
  const cards = [...TESTIMONIALS, ...TESTIMONIALS];
  return (
    <section id="testimonials" className="py-20 lg:py-28 overflow-hidden scroll-mt-20">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 mb-14 text-center">
        <p className="text-sm font-semibold text-primary-600 mb-3 tracking-wide uppercase">Testimonials</p>
        <h2 className="text-3xl lg:text-4xl font-bold text-foreground tracking-tight">
          Loved by HOAs across the Philippines
        </h2>
        <p className="mt-4 text-muted-foreground max-w-xl mx-auto">
          Hear what board members, treasurers, and security teams are saying about HOA-Connect.
        </p>
      </div>

      <div className="marquee group">
        <div className="marquee-track flex gap-5">
          {cards.map((t, i) => (
            <TestimonialCard key={i} t={t} />
          ))}
        </div>
      </div>
    </section>
  );
}

function Pricing() {
  return (
    <section id="pricing" className="relative py-20 lg:py-28 bg-slate-50/50 border-y border-border scroll-mt-20 overflow-hidden">
      {/* Aurora gradient mesh */}
      <div
        className="absolute -top-32 left-1/4 w-[600px] h-[600px] rounded-full opacity-25 blur-3xl -z-10"
        style={{ background: "radial-gradient(circle, #818cf8 0%, transparent 70%)" }}
        aria-hidden
      />
      <div
        className="absolute -bottom-40 right-0 w-[500px] h-[500px] rounded-full opacity-20 blur-3xl -z-10"
        style={{ background: "radial-gradient(circle, #c084fc 0%, transparent 70%)" }}
        aria-hidden
      />
      <div
        className="absolute top-1/3 -left-32 w-[400px] h-[400px] rounded-full opacity-20 blur-3xl -z-10"
        style={{ background: "radial-gradient(circle, #60a5fa 0%, transparent 70%)" }}
        aria-hidden
      />

      {/* Grid pattern bg */}
      <div className="absolute inset-0 -z-10 opacity-[0.4]" aria-hidden>
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="priceGrid" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgb(37 99 235 / 0.06)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#priceGrid)" />
        </svg>
      </div>

      {/* Decorative spinning ring (top-left) */}
      <div className="hidden lg:block absolute top-16 left-16 w-32 h-32 -z-10 animate-spin-slow-rev opacity-40" aria-hidden>
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <circle cx="50" cy="50" r="46" fill="none" stroke="rgb(99 102 241)" strokeWidth="1.5" strokeDasharray="2 6" />
          <circle cx="50" cy="50" r="32" fill="none" stroke="rgb(99 102 241)" strokeWidth="1" strokeDasharray="1 4" />
        </svg>
      </div>

      {/* Floating geometric shapes */}
      <div
        className="hidden md:block absolute top-24 right-12 w-12 h-12 rounded-xl rotate-12 -z-10 opacity-80 animate-float-slow shadow-lg"
        style={{ background: "linear-gradient(135deg, #a78bfa 0%, #6366f1 100%)" }}
        aria-hidden
      />
      <div
        className="hidden md:block absolute bottom-20 left-[20%] w-8 h-8 rounded-lg -rotate-12 -z-10 opacity-70 animate-float"
        style={{ background: "linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)" }}
        aria-hidden
      />
      <div
        className="hidden lg:block absolute bottom-32 right-[18%] -z-10 opacity-50"
        aria-hidden
      >
        <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
          <path d="M20 5v30M5 20h30" stroke="rgb(99 102 241)" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>

      <div className="relative max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="max-w-2xl mx-auto text-center mb-14">
          <p className="text-sm font-semibold text-primary-600 mb-3 tracking-wide uppercase">Pricing</p>
          <h2 className="text-3xl lg:text-4xl font-bold text-foreground tracking-tight">
            Plans that grow with your community
          </h2>
          <p className="mt-4 text-muted-foreground">
            Start free during our pilot. Upgrade when you're ready for online payments and visitor management.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-5 lg:gap-6 max-w-5xl mx-auto">
          {PRICING.map((tier) => (
            <div key={tier.name} className="relative">
              {/* Glow halo behind highlighted card */}
              {tier.highlighted && (
                <div
                  className="absolute -inset-3 rounded-3xl blur-2xl -z-10 opacity-70"
                  style={{ background: "linear-gradient(135deg, rgba(99,102,241,0.45), rgba(59,130,246,0.45), rgba(168,85,247,0.45))" }}
                  aria-hidden
                />
              )}
              <div
                className={`relative h-full rounded-2xl border p-7 flex flex-col overflow-hidden ${
                  tier.highlighted
                    ? "border-primary-300/60 bg-white shadow-2xl ring-1 ring-primary-200"
                    : "border-border bg-white/90 backdrop-blur-sm shadow-sm"
                }`}
              >
                {/* Decorative corner gradient */}
                <div
                  className={`absolute -top-10 -right-10 w-32 h-32 rounded-full blur-2xl ${
                    tier.highlighted ? "opacity-25" : "opacity-10"
                  }`}
                  style={{ background: "linear-gradient(135deg, #6366f1, #3b82f6)" }}
                  aria-hidden
                />
                {tier.highlighted && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-gradient-to-r from-primary-600 to-indigo-600 text-white text-[11px] font-semibold tracking-wide uppercase shadow-lg">
                    Most popular
                  </div>
                )}
                <h3 className="relative font-semibold text-foreground">{tier.name}</h3>
                <p className="relative text-sm text-muted-foreground mt-1">{tier.desc}</p>
                <div className="relative mt-5 flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-foreground tracking-tight">{tier.price}</span>
                  <span className="text-sm text-muted-foreground">/{tier.period}</span>
                </div>
                <ul className="relative mt-6 space-y-3 flex-1">
                  {tier.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm text-foreground">
                      <CheckCircle2 className="h-4 w-4 text-primary-600 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link to="/signup" className="relative mt-7">
                  <Button
                    className="w-full"
                    variant={tier.highlighted ? "default" : "outline"}
                  >
                    {tier.cta}
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FAQ() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="py-20 lg:py-28 scroll-mt-20">
      <div className="max-w-3xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="text-center mb-14">
          <p className="text-sm font-semibold text-primary-600 mb-3 tracking-wide uppercase">FAQ</p>
          <h2 className="text-3xl lg:text-4xl font-bold text-foreground tracking-tight">
            Frequently asked questions
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((f, i) => {
            const isOpen = open === i;
            return (
              <div
                key={f.q}
                className="rounded-xl border border-border bg-white overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-slate-50 transition-colors"
                >
                  <span className="font-medium text-foreground text-sm">{f.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm text-muted-foreground leading-relaxed">
                    {f.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function FinalCTA() {
  return (
    <section className="py-16 lg:py-20">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div
          className="relative rounded-3xl p-10 lg:p-16 overflow-hidden text-center text-white"
          style={{ background: "linear-gradient(160deg, #1e3a8a 0%, #1d4ed8 40%, #3b82f6 100%)" }}
        >
          <div className="absolute inset-0 opacity-[0.06]" aria-hidden>
            <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id="ctaDots" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1.5" fill="white" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#ctaDots)" />
            </svg>
          </div>
          <h2 className="relative text-3xl lg:text-4xl font-bold tracking-tight max-w-2xl mx-auto leading-tight">
            Ready to simplify your HOA?
          </h2>
          <p className="relative mt-4 text-blue-100 max-w-xl mx-auto">
            Join the pilot. Set up your community in an afternoon and see what modern HOA management feels like.
          </p>
          <div className="relative mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/signup">
              <Button
                size="lg"
                variant="outline"
                className="w-full sm:w-auto bg-white text-primary-700 border-white hover:bg-blue-50 hover:border-white hover:text-primary-700 shadow-xl"
              >
                Get started free
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/login">
              <Button
                size="lg"
                variant="ghost"
                className="w-full sm:w-auto text-white hover:bg-white/10 hover:text-white"
              >
                Sign in
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  const cols = [
    {
      title: "Product",
      links: [
        { label: "Features", href: "#features" },
        { label: "How it works", href: "#how" },
        { label: "Pricing", href: "#pricing" },
        { label: "FAQ", href: "#faq" },
      ],
    },
    {
      title: "Company",
      links: [
        { label: "About", href: "#" },
        { label: "Contact", href: "mailto:hello@hoa-connect.com" },
        { label: "Support", href: "mailto:support@hoa-connect.com" },
      ],
    },
  ];

  return (
    <footer className="border-t border-border bg-white">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 py-14">
        <div className="grid md:grid-cols-4 gap-10">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-primary-600 flex items-center justify-center">
                <Building2 className="h-4 w-4 text-white" />
              </div>
              <span className="font-bold text-foreground text-lg tracking-tight">HOA-Connect</span>
            </div>
            <p className="mt-4 text-sm text-muted-foreground max-w-sm leading-relaxed">
              Modern homeowners association management — billing, payments, residents, and visitors,
              all in one place.
            </p>
          </div>

          {cols.map((col) => (
            <div key={col.title}>
              <h4 className="text-xs font-semibold text-foreground uppercase tracking-wide mb-4">
                {col.title}
              </h4>
              <ul className="space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a
                      href={l.href}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 pt-6 border-t border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} HOA-Connect. All rights reserved.
          </p>
          <p className="text-xs text-muted-foreground/80">
            Hero photo by{" "}
            <a
              href="https://unsplash.com/@maximtolchinskiy"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground underline"
            >
              Maxim Tolchinskiy
            </a>{" "}
            on Unsplash
          </p>
        </div>

        <div className="-mb-8">
          <LegalFooter />
        </div>
      </div>
    </footer>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-foreground">
      <LandingNav />
      <main>
        <Hero />
        <TrustStrip />
        <Features />
        <HowItWorks />
        <Testimonials />
        <Pricing />
        <FAQ />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  );
}
