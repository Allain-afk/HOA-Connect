import { useState } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Modal, ModalActions } from "../../components/ui/Modal";
import { Button } from "../../components/ui/Button";
import { Callout } from "../../components/ui/Callout";
import { Field, Input } from "../../components/ui/Form";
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
    <Modal open={open} onClose={close} title={credential ? "Guard access ready" : "Invite a guard"} size="sm">
      {!credential ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Display name">
            <Input
              type="text"
              required
              maxLength={80}
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              placeholder="Roy Santos"
            />
          </Field>
          <Field label="Email (used to sign in)">
            <Input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="guard@hoa.local"
            />
          </Field>
          <p className="text-xs text-slate-500">
            We'll create their login account and show a one-time password on the next screen. Note it down —
            it cannot be recovered after you close this dialog.
          </p>
          <ModalActions>
            <Button variant="secondary" onClick={close}>Cancel</Button>
            <Button type="submit" isLoading={isPending}>{isPending ? "Provisioning…" : "Create access"}</Button>
          </ModalActions>
        </form>
      ) : (
        <div className="space-y-4">
          <Callout tone="success">
            <p className="font-semibold">{credential.display_name}</p>
            <p className="break-all">{credential.email}</p>
          </Callout>
          <div className="space-y-1.5">
            <p className="text-[13px] font-medium text-slate-700">Temporary password</p>
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 break-all rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-sm">
                {credential.temporary_password}
              </code>
              <Button variant="secondary" onClick={copyPassword} aria-label="Copy temporary password">
                <Copy className="h-4 w-4" aria-hidden="true" />
                Copy
              </Button>
            </div>
          </div>
          <Callout tone="warning">
            This password is shown once. Share it with the guard now and have them sign in at <strong>/login</strong>.
          </Callout>
          <ModalActions>
            <Button onClick={close}>Done</Button>
          </ModalActions>
        </div>
      )}
    </Modal>
  );
}
