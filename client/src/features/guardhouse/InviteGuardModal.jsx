import { useState } from "react";
import { Copy, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "../../components/ui/Modal";
import { Button } from "../../components/ui/Button";
import { useProvisionGuardAccess } from "./useGuardAccess";

export function InviteGuardModal({ open, onClose }) {
  const { mutateAsync, isPending } = useProvisionGuardAccess();
  const [form, setForm] = useState({ email: "", displayName: "" });
  const [credential, setCredential] = useState(null);

  function close() {
    setCredential(null);
    setForm({ email: "", displayName: "" });
    onClose();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    try {
      const result = await mutateAsync({
        email: form.email.trim(),
        displayName: form.displayName.trim(),
      });
      setCredential(result);
    } catch {
      // mutation toasts the error
    }
  }

  async function copyPassword() {
    if (!credential?.temporary_password) return;
    try {
      await navigator.clipboard.writeText(credential.temporary_password);
      toast.success("Temporary password copied");
    } catch {
      toast.info("Temporary password", { description: credential.temporary_password });
    }
  }

  return (
    <Modal open={open} onClose={close} title={credential ? "Guard access ready" : "Invite a guard"}>
      {!credential ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Display name" required>
            <input
              type="text"
              required
              maxLength={80}
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder="Roy Santos"
            />
          </Field>
          <Field label="Email (used to sign in)" required>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder="guard@hoa.local"
            />
          </Field>
          <p className="text-[11px] text-slate-500">
            We'll create their login account and show a one-time password on the next screen. Note it down —
            it cannot be recovered after you close this modal.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Provisioning…</> : "Create access"}
            </Button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-4 rounded-lg bg-emerald-50 border border-emerald-200">
            <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center">
              <ShieldCheck className="h-5 w-5 text-emerald-700" />
            </div>
            <div className="text-sm">
              <p className="font-semibold text-emerald-900">{credential.display_name}</p>
              <p className="text-emerald-800">{credential.email}</p>
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Temporary password</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm break-all">
                {credential.temporary_password}
              </code>
              <Button type="button" variant="outline" onClick={copyPassword}>
                <Copy className="h-4 w-4" />
                Copy
              </Button>
            </div>
            <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2 mt-2">
              ⚠ This password is shown once. Share it with the guard now and have them sign in at <strong>/login</strong>.
            </p>
          </div>
          <div className="flex justify-end pt-2">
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
