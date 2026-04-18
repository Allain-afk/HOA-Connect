import { useState } from "react";
import { Copy, KeyRound, Loader2, Mail, ShieldCheck } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { FormField, Input } from "../../components/ui/Form";
import { Modal } from "../../components/ui/Modal";
import { useProvisionResidentAccess } from "./useResidents";

function createInitialForm(resident) {
  return {
    email: resident?.email ?? "",
    fullName: resident?.owner_name ?? "",
  };
}

export function ResidentAccessModal({ open, onClose, resident }) {
  const [form, setForm] = useState(() => createInitialForm(resident));
  const [result, setResult] = useState(null);
  const [copyMessage, setCopyMessage] = useState("");
  const { mutate: provisionAccess, isPending } = useProvisionResidentAccess();

  if (!resident) return null;

  const handleClose = () => {
    setResult(null);
    setCopyMessage("");
    onClose();
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setResult(null);

    provisionAccess(
      {
        residentId: resident.id,
        email: form.email,
        fullName: form.fullName || resident.owner_name,
      },
      {
        onSuccess: (response) => setResult(response),
        onError: (error) => setResult({ error: error.message }),
      }
    );
  };

  const handleCopy = async (value, label) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopyMessage(`${label} copied.`);
      window.setTimeout(() => setCopyMessage(""), 1600);
    } catch {
      setCopyMessage(`Unable to copy ${label.toLowerCase()}.`);
    }
  };

  const title = result && !result.error ? "Resident Access Ready" : "Create Resident Access";

  return (
    <Modal open={open} onClose={handleClose} title={title} size="sm">
      {result && !result.error ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-emerald-900">
                  Portal access is ready for {resident.owner_name}.
                </p>
                <p className="mt-1 text-sm text-emerald-800">
                  No email was sent. Use the resident email and temporary password below to test sign in right away.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200 bg-white px-3 py-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Email
                  </p>
                  <p className="mt-1 truncate text-sm font-medium text-slate-900">{result.email}</p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => handleCopy(result.email, "Email")}>
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </Button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white px-3 py-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Temporary Password
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold text-slate-900">
                    {result.temporary_password}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleCopy(result.temporary_password, "Password")}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </Button>
              </div>
            </div>
          </div>

          {copyMessage && <p className="text-xs font-medium text-blue-600">{copyMessage}</p>}

          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
            This 12-character test password is shown once from the admin console. No notification email is sent.
          </div>

          <Button type="button" onClick={handleClose} className="w-full">
            Close
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-sm font-semibold text-slate-900">{resident.owner_name}</p>
            <p className="mt-1 text-xs uppercase tracking-[0.2em] text-slate-400">
              Unit {resident.unit_number}
            </p>
          </div>

          <p className="text-sm text-muted-foreground">
            Create a resident login linked to the selected unit. No email will be sent. The resident can sign in immediately with the generated test password.
          </p>

          <FormField label="Resident email">
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="email"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
                placeholder="resident@example.com"
                className="pl-9"
                required
              />
            </div>
          </FormField>

          <FormField label="Full name">
            <Input
              type="text"
              value={form.fullName}
              onChange={(event) => setForm({ ...form, fullName: event.target.value })}
              placeholder="Resident full name"
              required
            />
          </FormField>

          {result?.error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
              {result.error}
            </div>
          )}

          <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs text-blue-700">
            A 12-character alphanumeric test password will be generated once and linked to this resident&apos;s unit record. No email will be sent.
          </div>

          <div className="flex gap-2 pt-1">
            <Button type="button" variant="outline" onClick={handleClose} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" disabled={isPending} className="flex-1">
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
              {isPending ? "Creating..." : "Create Access"}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
