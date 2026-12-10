import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { Callout } from "../../components/ui/Callout";
import { Field, Input, Select } from "../../components/ui/Form";
import { Modal, ModalActions } from "../../components/ui/Modal";
import { useCreateResident, useUpdateResident } from "./useResidents";

const DUE_DAY_OPTIONS = Array.from({ length: 28 }, (_, index) => index + 1);

function createInitialForm(resident) {
  return {
    unit_number: resident?.unit_number ?? "",
    owner_name: resident?.owner_name ?? "",
    email: resident?.email ?? "",
    phone: resident?.phone ?? "",
    monthly_dues: resident?.monthly_dues ?? "",
    default_due_day: String(resident?.default_due_day ?? 1),
  };
}

export function ResidentForm({ open, onClose, resident }) {
  const isEdit = !!resident;
  const { mutate: create, isPending: creating } = useCreateResident();
  const { mutate: update, isPending: updating } = useUpdateResident();
  const isPending = creating || updating;

  const [form, setForm] = useState(() => createInitialForm(resident));
  const [error, setError] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    setError("");

    const payload = {
      ...form,
      monthly_dues: parseFloat(form.monthly_dues),
      default_due_day: parseInt(form.default_due_day, 10),
    };

    if (!Number.isInteger(payload.default_due_day) || payload.default_due_day < 1 || payload.default_due_day > 28) {
      setError("Default due day must be a whole number between 1 and 28.");
      return;
    }

    if (isEdit) {
      update(
        { id: resident.id, ...payload },
        { onSuccess: onClose, onError: (updateError) => setError(updateError.message) }
      );
      return;
    }

    create(payload, { onSuccess: onClose, onError: (createError) => setError(createError.message) });
  };

  const field = (key) => ({
    value: form[key],
    onChange: (event) => setForm({ ...form, [key]: event.target.value }),
  });

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? "Edit resident" : "Add resident"} size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Unit number">
            <Input id="unit_number" placeholder="A-101" required {...field("unit_number")} />
          </Field>
          <Field label="Monthly dues (PHP)">
            <Input id="monthly_dues" type="number" min="0" step="0.01" placeholder="500.00" required {...field("monthly_dues")} />
          </Field>
        </div>

        <Field label="Full name">
          <Input id="owner_name" placeholder="Juan dela Cruz" required {...field("owner_name")} />
        </Field>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Email address">
            <Input id="email" type="email" placeholder="juan@email.com" {...field("email")} />
          </Field>
          <Field label="Phone (for SMS)">
            <Input id="phone" type="tel" placeholder="09171234567" {...field("phone")} />
          </Field>
        </div>

        <div>
          <label htmlFor="default_due_day" className="mb-1.5 block text-[13px] font-medium text-slate-700">
            Default due day
          </label>
          <Select id="default_due_day" aria-describedby="due-day-hint" wrapperClassName="sm:w-40" {...field("default_due_day")}>
            {DUE_DAY_OPTIONS.map((day) => (
              <option key={day} value={day}>
                Day {day}
              </option>
            ))}
          </Select>
          <p id="due-day-hint" className="mt-1.5 text-xs text-slate-500">
            Invoices default to <strong className="font-semibold">day {form.default_due_day || "1"}</strong> each month.
            You can still override the due date during invoice generation.
          </p>
        </div>

        {error && <Callout tone="danger">{error}</Callout>}

        <ModalActions>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isPending}>
            {isPending ? "Saving..." : isEdit ? "Save changes" : "Add resident"}
          </Button>
        </ModalActions>
      </form>
    </Modal>
  );
}
