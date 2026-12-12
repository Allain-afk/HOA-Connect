import { useState } from "react";
import { toast } from "sonner";
import { Button } from "../../components/ui/Button";
import { Callout } from "../../components/ui/Callout";
import { Field, Input } from "../../components/ui/Form";
import { Modal, ModalActions } from "../../components/ui/Modal";
import { focusRing } from "../../components/ui/tokens";
import { cn } from "../../lib/utils";
import { useManualVisitorCheckin } from "./useVisitorLogs";

const PURPOSES = [
  { id: "delivery", label: "Delivery" },
  { id: "meeting", label: "Meeting" },
  { id: "guest", label: "Guest" },
  { id: "service", label: "Service / Maintenance" },
  { id: "other", label: "Other" },
];

const INITIAL_FORM = {
  visitor_name: "",
  purpose: "delivery",
  unit_number: "",
  vehicle_plate: "",
  phone: "",
};

function ManualCheckInForm({ onClose }) {
  const checkin = useManualVisitorCheckin();
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState("");

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const trimmedName = form.visitor_name.trim();
    const trimmedUnit = form.unit_number.trim();

    if (!trimmedName) {
      setError("Visitor name is required.");
      return;
    }
    if (!trimmedUnit) {
      setError("Unit or destination is required.");
      return;
    }

    try {
      await checkin.mutateAsync({
        visitor_name: trimmedName,
        purpose: form.purpose,
        unit_number: trimmedUnit,
        vehicle_plate: form.vehicle_plate,
        phone: form.phone,
      });
      toast.success("Visitor logged", {
        description: `${trimmedName} · Unit ${trimmedUnit}`,
      });
      onClose();
    } catch (err) {
      setError(err?.message || "Could not record visitor entry.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field label="Visitor name">
        <Input
          type="text"
          required
          maxLength={80}
          autoComplete="name"
          autoCapitalize="words"
          autoFocus
          value={form.visitor_name}
          onChange={(e) => updateField("visitor_name", e.target.value)}
          placeholder="Juan Dela Cruz"
        />
      </Field>

      <fieldset>
        <legend className="mb-1.5 text-[13px] font-medium text-slate-700">Purpose of visit</legend>
        <div className="grid grid-cols-2 gap-2">
          {PURPOSES.map((p) => (
            <label key={p.id} className="cursor-pointer last:col-span-2">
              <input
                type="radio"
                name="manual-purpose"
                value={p.id}
                checked={form.purpose === p.id}
                onChange={() => updateField("purpose", p.id)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  "flex min-h-11 items-center justify-center rounded-md border border-slate-300 px-3 text-center text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50",
                  "peer-checked:border-primary-600 peer-checked:bg-primary-50 peer-checked:text-primary-800",
                  focusRing,
                  "peer-focus-visible:ring-2 peer-focus-visible:ring-primary-600 peer-focus-visible:ring-offset-2"
                )}
              >
                {p.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <Field label="Unit / destination">
        <Input
          type="text"
          required
          maxLength={20}
          autoComplete="off"
          autoCapitalize="characters"
          value={form.unit_number}
          onChange={(e) => updateField("unit_number", e.target.value)}
          placeholder="A-101"
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-3">
        <Field label="Vehicle plate" optional>
          <Input
            type="text"
            maxLength={15}
            autoComplete="off"
            autoCapitalize="characters"
            value={form.vehicle_plate}
            onChange={(e) => updateField("vehicle_plate", e.target.value)}
            placeholder="ABC 1234"
          />
        </Field>
        <Field label="Phone" optional>
          <Input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={20}
            value={form.phone}
            onChange={(e) => updateField("phone", e.target.value)}
            placeholder="0917..."
          />
        </Field>
      </div>

      {error && <Callout tone="danger">{error}</Callout>}

      <ModalActions>
        <Button variant="secondary" size="lg" onClick={onClose} disabled={checkin.isPending}>
          Cancel
        </Button>
        <Button type="submit" size="lg" isLoading={checkin.isPending}>
          {checkin.isPending ? "Recording…" : "Record entry"}
        </Button>
      </ModalActions>
    </form>
  );
}

export function ManualCheckInDialog({ open, onClose }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Manual visitor check-in"
      description="Record a visitor when they cannot scan the gate QR code."
      size="md"
    >
      {open && <ManualCheckInForm onClose={onClose} />}
    </Modal>
  );
}
