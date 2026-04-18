import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { FormField, Input, Select } from "../../components/ui/Form";
import { Modal } from "../../components/ui/Modal";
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
    <Modal open={open} onClose={onClose} title={isEdit ? "Edit Resident" : "Add Resident"} size="md">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="Unit Number" className="col-span-1">
            <Input id="unit_number" placeholder="A-101" required {...field("unit_number")} />
          </FormField>
          <FormField label="Monthly Dues (PHP)" className="col-span-1">
            <Input
              id="monthly_dues"
              type="number"
              min="0"
              step="0.01"
              placeholder="500.00"
              required
              {...field("monthly_dues")}
            />
          </FormField>
        </div>

        <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-700">Billing Defaults</p>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-[180px_1fr] sm:items-end">
            <FormField label="Default Due Day" className="mb-0">
              <Select id="default_due_day" {...field("default_due_day")}>
                {DUE_DAY_OPTIONS.map((day) => (
                  <option key={day} value={day}>
                    Day {day}
                  </option>
                ))}
              </Select>
            </FormField>
            <p className="text-xs text-blue-700">
              Resident invoices will default to <strong>day {form.default_due_day || "1"}</strong> each month.
              Admin can still override due date later during invoice generation.
            </p>
          </div>
        </div>

        <FormField label="Full Name">
          <Input id="owner_name" placeholder="Juan dela Cruz" required {...field("owner_name")} />
        </FormField>

        <FormField label="Email Address">
          <Input id="email" type="email" placeholder="juan@email.com" {...field("email")} />
        </FormField>

        <FormField label="Phone (for SMS)">
          <Input id="phone" type="tel" placeholder="09171234567" {...field("phone")} />
        </FormField>

        {error && (
          <div className="rounded-md border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <Button type="button" variant="outline" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button type="submit" disabled={isPending} className="flex-1">
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {isPending ? "Saving..." : isEdit ? "Save Changes" : "Add Resident"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
