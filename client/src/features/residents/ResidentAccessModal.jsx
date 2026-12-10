import { useState } from "react";
import { Copy, KeyRound } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Callout } from "../../components/ui/Callout";
import { Field, Input } from "../../components/ui/Form";
import { Modal, ModalActions } from "../../components/ui/Modal";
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

  const title = result && !result.error ? "Resident access ready" : "Create resident access";

  const credential = (label, value, copyLabel, mono) => (
    <div className="flex items-center justify-between gap-3 px-3 py-2.5">
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className={`mt-0.5 break-all text-sm font-medium text-slate-900 ${mono ? "font-mono" : ""}`}>{value}</p>
      </div>
      <Button variant="secondary" size="sm" onClick={() => handleCopy(value, copyLabel)} aria-label={`Copy ${copyLabel.toLowerCase()}`}>
        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
        Copy
      </Button>
    </div>
  );

  return (
    <Modal open={open} onClose={handleClose} title={title} size="sm">
      {result && !result.error ? (
        <div className="space-y-4">
          <Callout tone="success">
            <p className="font-semibold">Portal access is ready for {resident.owner_name}.</p>
            <p className="mt-0.5">
              No email was sent. Use the resident email and temporary password below to test sign in right away.
            </p>
          </Callout>

          <div className="divide-y divide-slate-200 rounded-md border border-slate-200">
            {credential("Email", result.email, "Email")}
            {credential("Temporary password", result.temporary_password, "Password", true)}
          </div>

          <p className="text-xs font-medium text-primary-700 empty:hidden" aria-live="polite">{copyMessage}</p>

          <Callout tone="warning">
            This 12-character test password is shown once from the admin console. No notification email is sent.
          </Callout>

          <ModalActions>
            <Button onClick={handleClose}>Close</Button>
          </ModalActions>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-sm text-slate-600">
            Create a resident login linked to <strong className="font-semibold text-slate-900">Unit {resident.unit_number}</strong> ({resident.owner_name}).
            The resident can sign in immediately with the generated test password.
          </p>

          <Field label="Resident email">
            <Input
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              placeholder="resident@example.com"
              required
            />
          </Field>

          <Field label="Full name">
            <Input
              type="text"
              value={form.fullName}
              onChange={(event) => setForm({ ...form, fullName: event.target.value })}
              placeholder="Resident full name"
              required
            />
          </Field>

          {result?.error && <Callout tone="danger">{result.error}</Callout>}

          <Callout>
            A 12-character alphanumeric test password will be generated once and linked to this resident&apos;s unit record. No email will be sent.
          </Callout>

          <ModalActions>
            <Button variant="secondary" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isPending}>
              {!isPending && <KeyRound className="h-4 w-4" aria-hidden="true" />}
              {isPending ? "Creating..." : "Create access"}
            </Button>
          </ModalActions>
        </form>
      )}
    </Modal>
  );
}
