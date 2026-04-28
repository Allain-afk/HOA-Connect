import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Copy, QrCode, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "../../components/ui/Modal";
import { Button } from "../../components/ui/Button";
import { buildPayLink } from "../../lib/payLink"; // we reuse the canonical-origin helper
import { useCreateVisitorPass } from "./useVisitorPasses";

function buildVisitLink(token) {
  if (!token) return null;
  // buildPayLink builds /pay/<token>; for visits we want /visit/<token> with the
  // same origin logic (VITE_PUBLIC_APP_URL preferred, else window.location.origin).
  const sample = buildPayLink("PLACEHOLDER");
  if (!sample) return null;
  return sample.replace("/pay/PLACEHOLDER", `/visit/${token}`);
}

function isoForLocalInput(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function CreateVisitorPassModal({ open, onClose }) {
  const { mutateAsync, isPending } = useCreateVisitorPass();
  const [form, setForm] = useState(() => {
    const now = new Date();
    const end = new Date(now.getTime() + 6 * 60 * 60 * 1000); // +6h default
    return {
      label: "",
      unit_number: "",
      valid_from: isoForLocalInput(now),
      valid_until: isoForLocalInput(end),
      max_uses: "",
    };
  });
  const [createdPass, setCreatedPass] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState(null);

  useEffect(() => {
    if (!createdPass?.access_token) {
      setQrDataUrl(null);
      return;
    }
    const url = buildVisitLink(createdPass.access_token);
    if (!url) return;
    QRCode.toDataURL(url, { width: 320, margin: 1, errorCorrectionLevel: "M" }).then(setQrDataUrl);
  }, [createdPass?.access_token]);

  function reset() {
    setCreatedPass(null);
    setQrDataUrl(null);
    const now = new Date();
    const end = new Date(now.getTime() + 6 * 60 * 60 * 1000);
    setForm({
      label: "",
      unit_number: "",
      valid_from: isoForLocalInput(now),
      valid_until: isoForLocalInput(end),
      max_uses: "",
    });
  }

  function close() {
    reset();
    onClose();
  }

  async function handleCreate(event) {
    event.preventDefault();
    try {
      const pass = await mutateAsync(form);
      setCreatedPass(pass);
    } catch {
      // mutation already toasts
    }
  }

  async function copyLink() {
    const url = buildVisitLink(createdPass?.access_token);
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Visit link copied", { description: url });
    } catch {
      toast.info("Visit link", { description: url });
    }
  }

  return (
    <Modal open={open} onClose={close} title={createdPass ? "Visitor pass ready" : "New visitor pass"}>
      {!createdPass ? (
        <form onSubmit={handleCreate} className="space-y-4">
          <Field label="Pass label" required>
            <input
              type="text"
              required
              maxLength={80}
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder="Saturday Block Party / Delivery for A-12"
            />
          </Field>
          <Field label="Unit / access point" required>
            <input
              type="text"
              required
              maxLength={20}
              value={form.unit_number}
              onChange={(e) => setForm({ ...form, unit_number: e.target.value })}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder="A-12"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Valid from" required>
              <input
                type="datetime-local"
                required
                value={form.valid_from}
                onChange={(e) => setForm({ ...form, valid_from: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </Field>
            <Field label="Valid until" required>
              <input
                type="datetime-local"
                required
                value={form.valid_until}
                onChange={(e) => setForm({ ...form, valid_until: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </Field>
          </div>
          <Field label="Max uses (optional)">
            <input
              type="number"
              min={1}
              value={form.max_uses}
              onChange={(e) => setForm({ ...form, max_uses: e.target.value })}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder="Leave blank for unlimited"
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating…</> : "Create pass"}
            </Button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="bg-slate-50 rounded-lg p-4 space-y-2 text-sm">
            <Row label="Label" value={createdPass.label} />
            <Row label="Unit" value={createdPass.unit_number} />
            <Row label="Valid until" value={new Date(createdPass.valid_until).toLocaleString("en-PH")} />
            {createdPass.max_uses != null && <Row label="Max uses" value={createdPass.max_uses} />}
          </div>

          <div className="flex flex-col items-center gap-3 py-2">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="Visitor pass QR"
                className="h-56 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-inner"
              />
            ) : (
              <div className="h-56 w-56 flex items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50">
                <QrCode className="h-10 w-10 text-slate-300" />
              </div>
            )}
            <p className="text-[11px] text-slate-400 text-center max-w-xs">
              Print this QR for the gate, or copy the link below to share over chat. Anyone who scans
              opens the visitor entry form.
            </p>
          </div>

          <div className="flex justify-between gap-2">
            <Button variant="outline" onClick={copyLink}>
              <Copy className="h-4 w-4" />
              Copy link
            </Button>
            <Button onClick={close}>Done</Button>
          </div>
        </div>
      )}
    </Modal>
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
    <div className="flex justify-between items-baseline">
      <span className="text-slate-500">{label}</span>
      <span className="text-slate-900 font-medium">{value}</span>
    </div>
  );
}
