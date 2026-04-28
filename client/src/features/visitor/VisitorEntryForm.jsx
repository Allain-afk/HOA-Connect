import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { CheckCircle2, ShieldCheck, Building2, Loader2, AlertTriangle } from "lucide-react";
import { callPublicFunction } from "../../lib/publicFunction";
import { Button } from "../../components/ui/Button";

const PURPOSES = [
  { id: "delivery", label: "Delivery" },
  { id: "meeting", label: "Meeting" },
  { id: "guest", label: "Guest" },
  { id: "service", label: "Service / Maintenance" },
  { id: "other", label: "Other" },
];

const STATUS_BADGE = {
  valid:     { label: "VALID", classes: "bg-emerald-100 text-emerald-700 border-emerald-300" },
  expired:   { label: "EXPIRED", classes: "bg-rose-100 text-rose-700 border-rose-300" },
  revoked:   { label: "REVOKED", classes: "bg-rose-100 text-rose-700 border-rose-300" },
  exhausted: { label: "USED UP", classes: "bg-amber-100 text-amber-800 border-amber-300" },
};

function formatDateTime(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function VisitorEntryForm() {
  const { token } = useParams();
  const [phase, setPhase] = useState("loading"); // loading | ready | submitting | done | invalid
  const [pass, setPass] = useState(null);
  const [hoaName, setHoaName] = useState(null);
  const [error, setError] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [form, setForm] = useState({
    visitor_name: "",
    purpose: "delivery",
    unit_number: "",
    vehicle_plate: "",
    phone: "",
  });

  useEffect(() => {
    let cancelled = false;
    async function lookup() {
      try {
        const data = await callPublicFunction("visitor-checkin-public", {
          token,
          action: "lookup",
        });
        if (cancelled) return;
        if (!data?.ok) {
          setError(data?.error ?? "Invalid QR code.");
          setPhase("invalid");
          return;
        }
        setPass(data.pass);
        setHoaName(data.hoa_name);
        setForm((prev) => ({ ...prev, unit_number: data.pass.unit_number ?? "" }));
        setPhase("ready");
      } catch (err) {
        if (cancelled) return;
        setError(err.message ?? "Could not load pass.");
        setPhase("invalid");
      }
    }
    if (token) lookup();
    return () => {
      cancelled = true;
    };
  }, [token]);

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setPhase("submitting");
    try {
      const data = await callPublicFunction("visitor-checkin-public", {
        token,
        action: "submit",
        ...form,
      });
      if (!data?.ok) {
        setError(data?.error ?? "Check-in failed.");
        setPhase("ready");
        return;
      }
      setReceipt(data);
      setPhase("done");
    } catch (err) {
      setError(err.message ?? "Check-in failed.");
      setPhase("ready");
    }
  }

  const statusKey = pass?.status ?? "valid";
  const badge = STATUS_BADGE[statusKey] ?? STATUS_BADGE.valid;
  const isBlocking = pass && pass.status !== "valid";

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2 mb-6 text-slate-600">
          <Building2 className="w-5 h-5" />
          <span className="text-sm font-medium">{hoaName ?? "HOA-Connect"} Guardhouse</span>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="bg-gradient-to-r from-blue-700 to-indigo-700 px-6 py-5 text-white">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider opacity-90">
              <ShieldCheck className="w-4 h-4" />
              Visitor Check-in
            </div>
            <h1 className="text-xl font-semibold mt-1">
              {phase === "done" ? "Check-in Recorded" : "Visitor Entry Form"}
            </h1>
          </div>

          <div className="p-6 space-y-5">
            {phase === "loading" && (
              <div className="py-12 flex flex-col items-center text-slate-500">
                <Loader2 className="w-8 h-8 animate-spin mb-3" />
                <p className="text-sm">Validating QR code…</p>
              </div>
            )}

            {phase === "invalid" && (
              <div className="py-8 text-center">
                <AlertTriangle className="w-10 h-10 mx-auto text-rose-500 mb-3" />
                <p className="text-rose-600 font-medium">{error ?? "Invalid QR code."}</p>
                <p className="text-sm text-slate-500 mt-2">
                  Please ask your host or the security guard for assistance.
                </p>
              </div>
            )}

            {(phase === "ready" || phase === "submitting") && pass && (
              <>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-900">{pass.label}</p>
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full border ${badge.classes}`}>
                      {badge.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Destination: <span className="font-medium text-slate-700">{pass.unit_number}</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    Valid until: <span className="font-medium text-slate-700">{formatDateTime(pass.valid_until)}</span>
                  </p>
                </div>

                {isBlocking && (
                  <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                    This pass is no longer valid. Your check-in attempt will still be recorded for the security log,
                    but the guard will be alerted.
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <Field label="Visitor name" required>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={form.visitor_name}
                      onChange={(e) => updateField("visitor_name", e.target.value)}
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      placeholder="Juan Dela Cruz"
                    />
                  </Field>

                  <Field label="Purpose of visit" required>
                    <select
                      value={form.purpose}
                      onChange={(e) => updateField("purpose", e.target.value)}
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      {PURPOSES.map((p) => (
                        <option key={p.id} value={p.id}>{p.label}</option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Unit / access point" required>
                    <input
                      type="text"
                      required
                      maxLength={20}
                      value={form.unit_number}
                      onChange={(e) => updateField("unit_number", e.target.value)}
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      placeholder="A-12"
                    />
                  </Field>

                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Vehicle plate (optional)">
                      <input
                        type="text"
                        maxLength={15}
                        value={form.vehicle_plate}
                        onChange={(e) => updateField("vehicle_plate", e.target.value)}
                        className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        placeholder="ABC 1234"
                      />
                    </Field>
                    <Field label="Phone (optional)">
                      <input
                        type="tel"
                        maxLength={20}
                        value={form.phone}
                        onChange={(e) => updateField("phone", e.target.value)}
                        className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        placeholder="0917..."
                      />
                    </Field>
                  </div>

                  {error && (
                    <p className="text-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
                      {error}
                    </p>
                  )}

                  <Button
                    type="submit"
                    disabled={phase === "submitting"}
                    className="w-full h-12 text-base"
                  >
                    {phase === "submitting" ? (
                      <span className="flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Recording…
                      </span>
                    ) : (
                      "Check in"
                    )}
                  </Button>

                  <p className="text-[11px] text-slate-400 text-center">
                    By submitting you confirm the information is accurate. The entry timestamp
                    is recorded by the server.
                  </p>
                </form>
              </>
            )}

            {phase === "done" && receipt && (
              <div className="py-4 text-center space-y-4">
                <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center ${
                  receipt.status === "valid" ? "bg-emerald-100" : "bg-amber-100"
                }`}>
                  {receipt.status === "valid" ? (
                    <CheckCircle2 className="w-9 h-9 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="w-9 h-9 text-amber-600" />
                  )}
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {receipt.status === "valid" ? "Welcome — you're checked in." : "Entry attempt logged."}
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    {receipt.status === "valid"
                      ? "Please proceed to the gate. The guard has been notified."
                      : "Please wait for a security guard. The pass status was: " + receipt.status + "."}
                  </p>
                </div>
                <div className="bg-slate-50 rounded-lg p-4 text-left text-sm space-y-1.5">
                  <Row label="Pass" value={receipt.pass_label} />
                  <Row label="Unit" value={receipt.unit_number} />
                  <Row label="Recorded at" value={formatDateTime(receipt.entered_at)} />
                  <Row label="Reference" value={receipt.log_id?.slice(0, 8).toUpperCase()} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, required, children }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
        {label} {required && <span className="text-rose-500">*</span>}
      </span>
      {children}
    </label>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between items-baseline text-sm">
      <span className="text-slate-500">{label}</span>
      <span className="text-slate-900 font-medium">{value}</span>
    </div>
  );
}
