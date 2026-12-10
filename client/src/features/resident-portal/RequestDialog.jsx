import { useState } from "react";
import { toast } from "sonner";
import { Button } from "../../components/ui/Button";
import { Callout } from "../../components/ui/Callout";
import { Field, Input, Textarea } from "../../components/ui/Form";
import { Modal, ModalActions } from "../../components/ui/Modal";
import { useCreateRequest } from "./usePortalData";

const EMPTY = { title: "", details: "", preferredSchedule: "" };

export function RequestDialog({ open, resident, onClose }) {
  // The draft survives closing the dialog; it clears only after a successful send.
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const create = useCreateRequest();

  const close = () => {
    setError("");
    onClose();
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    const title = form.title.trim();
    const details = form.details.trim();
    if (!title || !details) {
      setError("Please provide both a request title and details.");
      return;
    }
    try {
      await create.mutateAsync({
        hoa_id: resident.hoa_id,
        resident_id: resident.id,
        title,
        details,
        preferred_schedule: form.preferredSchedule.trim() || null,
      });
      setForm(EMPTY);
      toast.success("Request submitted", { description: "Your HOA can now review it." });
      onClose();
    } catch (submitError) {
      setError(submitError.message ?? "Could not submit maintenance request.");
    }
  };

  const field = (key) => ({
    value: form[key],
    onChange: (event) => setForm({ ...form, [key]: event.target.value }),
  });

  return (
    <Modal open={open} onClose={close} title="New maintenance request" size="md">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Request title">
          <Input {...field("title")} placeholder="Water leak in kitchen sink" maxLength={120} required />
        </Field>
        <Field label="Details">
          <Textarea {...field("details")} rows={5} maxLength={1000} placeholder="What happened, where, and how urgent it is." required />
        </Field>
        <Field label="Preferred schedule" optional>
          <Input {...field("preferredSchedule")} placeholder="Weekdays after 5:00 PM" maxLength={160} />
        </Field>
        {error && <Callout tone="danger">{error}</Callout>}
        <ModalActions>
          <Button variant="secondary" size="lg" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" size="lg" isLoading={create.isPending}>
            {create.isPending ? "Submitting…" : "Submit request"}
          </Button>
        </ModalActions>
      </form>
    </Modal>
  );
}
