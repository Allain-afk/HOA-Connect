import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Callout } from "../../components/ui/Callout";
import { Modal, ModalActions } from "../../components/ui/Modal";
import { focusRing } from "../../components/ui/tokens";
import { invoicePaid, invoiceRemaining } from "../../lib/billing";
import { PAYMENT_METHOD_LABELS, formatDate, formatPHP } from "../../lib/formatters";
import { buildPayLink } from "../../lib/payLink";
import { cn } from "../../lib/utils";
import { useDemoCheckoutAvailable, useDemoPayment } from "./usePortalData";

const PROVIDERS = ["gcash", "maya", "bpi"];

function PayQr({ value }) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(value, { width: 320, margin: 2 })
      .then((url) => !cancelled && setSrc(url))
      .catch(() => !cancelled && setSrc(null));
    return () => {
      cancelled = true;
    };
  }, [value]);

  return src ? <img src={src} alt="Scan to open the demo payment page" className="h-44 w-44 rounded-md border border-slate-200 p-1" /> : null;
}

function DemoCheckout({ invoice, onClose, onPaid }) {
  const [provider, setProvider] = useState("");
  const payment = useDemoPayment();
  const reference = provider ? `MOCK-${provider.toUpperCase()}-${invoice.id.slice(0, 8).toUpperCase()}` : "";
  const payUrl = buildPayLink(invoice.payment_token);

  const confirm = () => {
    payment.mutate(
      { invoiceId: invoice.id, provider, mockReference: reference },
      { onSuccess: (receipt) => onPaid({ ...receipt, provider, reference_no: receipt?.reference_no ?? reference }) }
    );
  };

  return (
    <div className="space-y-4">
      <Callout tone="warning">Demonstration checkout. No money moves, but a demo payment is written to this ledger.</Callout>
      <fieldset>
        <legend className="mb-2 text-[13px] font-medium text-slate-700">Payment provider</legend>
        <div className="grid grid-cols-3 gap-2">
          {PROVIDERS.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={provider === id}
              onClick={() => setProvider(id)}
              className={cn(
                "h-12 rounded-md border text-sm font-semibold",
                focusRing,
                provider === id ? "border-primary-600 bg-primary-50 text-primary-800" : "border-slate-300 text-slate-700 hover:bg-slate-50"
              )}
            >
              {PAYMENT_METHOD_LABELS[id]}
            </button>
          ))}
        </div>
      </fieldset>
      {provider && payUrl && (
        <div className="flex flex-col items-center gap-2">
          <PayQr value={payUrl} />
          <p className="font-mono text-xs text-slate-600">{reference}</p>
        </div>
      )}
      {payment.error && <Callout tone="danger">{payment.error.message}</Callout>}
      <ModalActions>
        <Button variant="secondary" size="lg" onClick={onClose}>
          Cancel
        </Button>
        <Button size="lg" disabled={!provider} isLoading={payment.isPending} onClick={confirm}>
          {payment.isPending ? "Processing…" : "Done paying"}
        </Button>
      </ModalActions>
    </div>
  );
}

export function PayDialog({ open, invoice, unit, onClose }) {
  const [receipt, setReceipt] = useState(null);
  const demo = useDemoCheckoutAvailable(open ? invoice?.payment_token : null);

  const close = () => {
    setReceipt(null);
    onClose();
  };

  let content;
  if (receipt) {
    content = (
      <div className="space-y-4 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-teal-600" aria-hidden="true" />
        <div>
          <p className="text-base font-semibold text-slate-900">Demo payment recorded</p>
          <p className="mt-1 text-sm text-slate-600">
            {formatPHP(receipt.amount_paid)} via {PAYMENT_METHOD_LABELS[receipt.provider]}
          </p>
          <p className="mt-1 break-all font-mono text-xs text-slate-500">{receipt.reference_no}</p>
        </div>
        <Button size="lg" block onClick={close}>
          Done
        </Button>
      </div>
    );
  } else if (!invoice) {
    content = (
      <div className="space-y-4">
        <Callout tone="success">You have no unpaid invoices. Your account is up to date.</Callout>
        <Button variant="secondary" size="lg" block onClick={close}>
          Close
        </Button>
      </div>
    );
  } else {
    content = (
      <div className="space-y-4">
        <div className="rounded-lg bg-slate-50 p-4">
          <p className="text-sm font-semibold text-slate-900">{invoice.period_label}</p>
          <p className="text-xs text-slate-500">Due {formatDate(invoice.due_date)}</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-slate-900">{formatPHP(invoiceRemaining(invoice))}</p>
          {invoicePaid(invoice) > 0 && (
            <p className="mt-1 text-xs text-slate-600">
              {formatPHP(invoicePaid(invoice))} already paid of {formatPHP(invoice.total_due)}
            </p>
          )}
        </div>
        {demo.isLoading ? (
          <p role="status" className="flex items-center justify-center gap-2 py-3 text-sm text-slate-600">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Checking payment options…
          </p>
        ) : demo.data ? (
          <DemoCheckout invoice={invoice} onClose={close} onPaid={setReceipt} />
        ) : (
          <>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Pay through your HOA office</h3>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-slate-700">
                <li>Contact the office for the accepted payment channels.</li>
                <li>
                  Quote <strong>Unit {unit}</strong> and <strong>{invoice.period_label}</strong>.
                </li>
                <li>Keep your receipt. The payment appears here once the HOA records it.</li>
              </ol>
            </div>
            <p className="text-xs text-slate-500">Online payment is not available.</p>
            <Button size="lg" block onClick={close}>
              Close
            </Button>
          </>
        )}
      </div>
    );
  }

  return (
    <Modal open={open} onClose={close} title="Pay dues" size="sm">
      {content}
    </Modal>
  );
}
