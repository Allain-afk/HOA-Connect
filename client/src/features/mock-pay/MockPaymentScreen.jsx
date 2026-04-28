import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { CheckCircle2, ShieldCheck, Building2, Loader2 } from "lucide-react";
import { invokeSupabaseFunction } from "../../lib/supabase";
import { Button } from "../../components/ui/Button";

const METHODS = [
  { id: "gcash", label: "GCash", accent: "bg-sky-500" },
  { id: "maya",  label: "Maya",  accent: "bg-emerald-500" },
  { id: "bpi",   label: "BPI",   accent: "bg-amber-500" },
];

function pesos(value) {
  const num = Number(value) || 0;
  return num.toLocaleString("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
  });
}

export default function MockPaymentScreen() {
  const { token } = useParams();
  const [phase, setPhase] = useState("loading"); // loading | ready | paying | done | invalid
  const [invoice, setInvoice] = useState(null);
  const [error, setError] = useState(null);
  const [method, setMethod] = useState("gcash");
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function lookup() {
      try {
        const data = await invokeSupabaseFunction("mock-pay-public", { token, action: "lookup" });
        if (cancelled) return;
        if (!data?.ok) {
          setError(data?.error ?? "Invalid payment link.");
          setPhase("invalid");
          return;
        }
        setInvoice(data);
        if (data.status === "paid" || (data.remaining ?? 0) <= 0) {
          setReceipt({ already_paid: true, status: "paid" });
          setPhase("done");
        } else {
          setPhase("ready");
        }
      } catch (err) {
        if (cancelled) return;
        setError(err.message ?? "Could not load invoice.");
        setPhase("invalid");
      }
    }
    if (token) lookup();
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function handlePay() {
    setPhase("paying");
    setError(null);
    try {
      const data = await invokeSupabaseFunction("mock-pay-public", {
        token,
        action: "pay",
        method,
      });
      if (!data?.ok) {
        setError(data?.error ?? "Payment was rejected.");
        setPhase("ready");
        return;
      }
      setReceipt(data);
      setPhase("done");
    } catch (err) {
      setError(err.message ?? "Payment failed.");
      setPhase("ready");
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2 mb-6 text-slate-600">
          <Building2 className="w-5 h-5" />
          <span className="text-sm font-medium">HOA-Connect Secure Payment</span>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-600 to-blue-600 px-6 py-5 text-white">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider opacity-90">
              <ShieldCheck className="w-4 h-4" />
              Mock Payment Gateway
            </div>
            <h1 className="text-xl font-semibold mt-1">
              {phase === "done" ? "Payment Complete" : "Confirm your payment"}
            </h1>
          </div>

          <div className="p-6 space-y-5">
            {phase === "loading" && (
              <div className="py-12 flex flex-col items-center text-slate-500">
                <Loader2 className="w-8 h-8 animate-spin mb-3" />
                <p className="text-sm">Loading invoice…</p>
              </div>
            )}

            {phase === "invalid" && (
              <div className="py-8 text-center">
                <p className="text-rose-600 font-medium">{error ?? "Invalid link."}</p>
                <p className="text-sm text-slate-500 mt-2">
                  Please contact your HOA administrator if you believe this is a mistake.
                </p>
              </div>
            )}

            {(phase === "ready" || phase === "paying") && invoice && (
              <>
                <InvoiceSummary invoice={invoice} />

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    Payment method
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {METHODS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMethod(m.id)}
                        disabled={phase === "paying"}
                        className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                          method === m.id
                            ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                            : "border-slate-200 text-slate-700 hover:border-slate-300"
                        }`}
                      >
                        <span className={`inline-block w-2 h-2 rounded-full ${m.accent} mr-2`} />
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {error && (
                  <p className="text-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
                    {error}
                  </p>
                )}

                <Button
                  onClick={handlePay}
                  disabled={phase === "paying"}
                  className="w-full h-12 text-base"
                >
                  {phase === "paying" ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Processing…
                    </span>
                  ) : (
                    `Pay ${pesos(invoice.remaining)} now`
                  )}
                </Button>

                <p className="text-[11px] text-slate-400 text-center">
                  This is a simulated payment portal. No real funds are transferred.
                </p>
              </>
            )}

            {phase === "done" && (
              <div className="py-4 text-center space-y-4">
                <div className="mx-auto w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center">
                  <CheckCircle2 className="w-9 h-9 text-emerald-600" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {receipt?.already_paid ? "Already paid" : "Payment successful"}
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    {receipt?.already_paid
                      ? "This invoice was already settled."
                      : "Your payment has been recorded and your account updated in real time."}
                  </p>
                </div>
                {invoice && (
                  <div className="bg-slate-50 rounded-lg p-4 text-left text-sm space-y-1.5">
                    <Row label="Invoice" value={invoice.period_label} />
                    {invoice.resident?.unit_number && (
                      <Row
                        label="Unit"
                        value={`${invoice.resident.unit_number} — ${invoice.resident.owner_name ?? ""}`}
                      />
                    )}
                    {receipt?.reference_no && <Row label="Reference" value={receipt.reference_no} />}
                    {receipt?.amount_paid != null && (
                      <Row label="Amount paid" value={pesos(receipt.amount_paid)} />
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function InvoiceSummary({ invoice }) {
  return (
    <div className="bg-slate-50 rounded-lg p-4 space-y-2">
      <div className="flex justify-between items-baseline">
        <span className="text-xs uppercase tracking-wider text-slate-500">Billing for</span>
        <span className="text-sm font-medium text-slate-900">{invoice.period_label}</span>
      </div>
      {invoice.resident?.unit_number && (
        <Row
          label="Unit"
          value={`${invoice.resident.unit_number} — ${invoice.resident.owner_name ?? ""}`}
        />
      )}
      <Row label="Total due" value={pesos(invoice.total_due)} />
      {Number(invoice.amount_paid) > 0 && (
        <Row label="Already paid" value={pesos(invoice.amount_paid)} />
      )}
      <div className="pt-2 mt-2 border-t border-slate-200 flex justify-between items-baseline">
        <span className="text-sm font-semibold text-slate-700">Amount to pay</span>
        <span className="text-2xl font-bold text-indigo-600">{pesos(invoice.remaining)}</span>
      </div>
    </div>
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
