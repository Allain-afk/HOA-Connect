import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { CheckCircle2, ShieldCheck, Loader2 } from "lucide-react";
import { callPublicFunction } from "../../lib/publicFunction";
import { ServiceShell } from "../../components/public/ServiceShell";
import { Alert, SubmitButton } from "../../components/public/fields";
import { focusRing } from "../../components/public/styles";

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
        const data = await callPublicFunction("mock-pay-public", { token, action: "lookup" });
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
      const data = await callPublicFunction("mock-pay-public", {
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
    <ServiceShell
      context={"Secure Payment"}
      icon={ShieldCheck}
      eyebrow="Mock Payment Gateway"
      title={phase === "done" ? "Payment Complete" : "Confirm your payment"}
    >
            {phase === "loading" && (
              <div className="py-12 flex flex-col items-center text-slate-500">
                <Loader2 className="w-8 h-8 animate-spin mb-3" />
                <p className="text-sm">Loading invoice…</p>
              </div>
            )}

            {phase === "invalid" && (
              <div className="py-8 text-center">
                <p className="font-medium text-red-700">{error ?? "Invalid link."}</p>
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
                        aria-pressed={method === m.id}
                        className={`h-11 rounded-lg border px-3 text-sm font-medium transition-colors ${focusRing} ${
                          method === m.id
                            ? "border-primary-600 bg-primary-50 text-primary-700 ring-1 ring-primary-600"
                            : "border-slate-200 text-slate-700 hover:border-slate-300"
                        }`}
                      >
                        <span className={`inline-block w-2 h-2 rounded-full ${m.accent} mr-2`} />
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {error && <Alert>{error}</Alert>}

                <SubmitButton
                  type="button"
                  onClick={handlePay}
                  loading={phase === "paying"}
                  className="h-12 text-base"
                >
                  {phase === "paying" ? "Processing…" : `Pay ${pesos(invoice.remaining)} now`}
                </SubmitButton>

                <p className="text-center text-xs text-slate-500">
                  This is a simulated payment portal. No real funds are transferred.
                </p>
              </>
            )}

            {phase === "done" && (
              <div className="py-4 text-center space-y-4">
                <div className="mx-auto w-16 h-16 rounded-full bg-teal-50 flex items-center justify-center">
                  <CheckCircle2 className="w-9 h-9 text-teal-700" />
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
    </ServiceShell>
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
        <span className="text-2xl font-bold text-slate-900">{pesos(invoice.remaining)}</span>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between items-baseline gap-4 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className="min-w-0 break-words text-right text-slate-900 font-medium">{value}</span>
    </div>
  );
}
