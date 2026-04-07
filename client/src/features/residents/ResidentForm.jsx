import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Modal } from "../../components/ui/Modal";
import { Button } from "../../components/ui/Button";
import { Input, FormField } from "../../components/ui/Form";
import { useCreateResident, useUpdateResident } from "./useResidents";

export function ResidentForm({ open, onClose, resident }) {
  const isEdit = !!resident;
  const { mutate: create, isPending: creating } = useCreateResident();
  const { mutate: update, isPending: updating } = useUpdateResident();
  const isPending = creating || updating;

  const [form, setForm] = useState({
    unit_number: "", owner_name: "", email: "", phone: "", monthly_dues: "",
  });
  const [error, setError] = useState("");

  useEffect(() => {
    if (resident) {
      setForm({
        unit_number: resident.unit_number ?? "",
        owner_name: resident.owner_name ?? "",
        email: resident.email ?? "",
        phone: resident.phone ?? "",
        monthly_dues: resident.monthly_dues ?? "",
      });
    } else {
      setForm({ unit_number: "", owner_name: "", email: "", phone: "", monthly_dues: "" });
    }
    setError("");
  }, [resident, open]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    const payload = {
      ...form,
      monthly_dues: parseFloat(form.monthly_dues),
    };
    if (isEdit) {
      update({ id: resident.id, ...payload }, { onSuccess: onClose, onError: (err) => setError(err.message) });
    } else {
      create(payload, { onSuccess: onClose, onError: (err) => setError(err.message) });
    }
  };

  const field = (key) => ({
    value: form[key],
    onChange: (e) => setForm({ ...form, [key]: e.target.value }),
  });

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? "Edit Resident" : "Add Resident"} size="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Unit Number" className="col-span-1">
            <Input id="unit_number" placeholder="A-101" required {...field("unit_number")} />
          </FormField>
          <FormField label="Monthly Dues (₱)" className="col-span-1">
            <Input id="monthly_dues" type="number" min="0" step="0.01" placeholder="500.00" required {...field("monthly_dues")} />
          </FormField>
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
          <div className="rounded-md bg-destructive/10 border border-destructive/20 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <Button type="button" variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
          <Button type="submit" disabled={isPending} className="flex-1">
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {isPending ? "Saving..." : isEdit ? "Save Changes" : "Add Resident"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
