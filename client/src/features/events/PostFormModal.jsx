import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Modal } from "../../components/ui/Modal";
import { Button } from "../../components/ui/Button";
import { Input, Select, Textarea, FormField } from "../../components/ui/Form";
import { useCreatePost, useUpdatePost } from "./useCommunityPosts";
import {
  KIND_EVENT,
  KIND_OPTIONS,
  STATUS_ACTIVE,
  STATUS_OPTIONS,
  combineDateTime,
  splitDateTime,
  validatePostInput,
} from "./eventPostHelpers";

// Build initial form state from either an existing post (edit mode) or
// blank defaults (create mode).
function initialFormState(post) {
  if (post) {
    const { date: startDate, time: startTime } = splitDateTime(post.event_start);
    const { date: endDate,   time: endTime   } = splitDateTime(post.event_end);
    return {
      kind:        post.kind,
      title:       post.title ?? "",
      description: post.description ?? "",
      location:    post.location ?? "",
      startDate, startTime,
      endDate,   endTime,
      status:     post.status ?? STATUS_ACTIVE,
    };
  }
  return {
    kind:        KIND_EVENT,
    title:       "",
    description: "",
    location:    "",
    startDate:   "",
    startTime:   "",
    endDate:     "",
    endTime:     "",
    status:      STATUS_ACTIVE,
  };
}

export function PostFormModal({ open, onClose, post }) {
  const isEdit = !!post;
  const [form, setForm] = useState(() => initialFormState(post));
  const [errors, setErrors] = useState({});
  const titleRef = useRef(null);

  // Reset state whenever the modal opens for a different post (or for create).
  useEffect(() => {
    if (open) {
      setForm(initialFormState(post)); // eslint-disable-line react-hooks/set-state-in-effect
      setErrors({});
      // Defer focus past the dialog open animation.
      const id = window.setTimeout(() => titleRef.current?.focus(), 60);
      return () => window.clearTimeout(id);
    }
  }, [open, post]);

  const create = useCreatePost();
  const update = useUpdatePost();
  const pending = create.isPending || update.isPending;

  const isEvent = form.kind === KIND_EVENT;

  const eventStartIso = useMemo(
    () => combineDateTime(form.startDate, form.startTime),
    [form.startDate, form.startTime]
  );
  const eventEndIso = useMemo(
    () => combineDateTime(form.endDate, form.endTime),
    [form.endDate, form.endTime]
  );

  const setField = (key) => (e) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();

    const candidate = {
      kind:        form.kind,
      title:       form.title,
      description: form.description,
      ...(isEvent
        ? { location: form.location, event_start: eventStartIso, event_end: eventEndIso }
        : {}),
      ...(isEdit ? { status: form.status } : {}),
    };

    const v = validatePostInput(candidate);
    if (!v.ok) {
      setErrors(v.errors);
      return;
    }
    setErrors({});

    try {
      if (isEdit) {
        await update.mutateAsync({ id: post.id, patch: candidate });
        toast.success("Post updated", { description: candidate.title });
      } else {
        await create.mutateAsync(candidate);
        toast.success("Post created", { description: candidate.title });
      }
      onClose();
    } catch (err) {
      toast.error(isEdit ? "Could not update post" : "Could not create post", {
        description: err.message,
      });
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? "Edit Post" : "New Post"} size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Kind toggle. Disabled in edit mode — see spec §6.2 for why. */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-foreground/80 mb-1.5">
            Type
          </p>
          <div className="grid grid-cols-2 gap-2">
            {KIND_OPTIONS.map((opt) => {
              const active = form.kind === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={isEdit}
                  onClick={() => setForm((p) => ({ ...p, kind: opt.value }))}
                  className={
                    "rounded-lg border px-3 py-2 text-sm font-medium transition-all " +
                    (active
                      ? "border-primary-600 bg-primary-50 text-primary-700 shadow-sm"
                      : "border-slate-200 bg-white text-muted-foreground hover:border-primary-200") +
                    (isEdit ? " opacity-60 cursor-not-allowed" : " cursor-pointer")
                  }
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          {isEdit && (
            <p className="text-[11px] text-muted-foreground mt-1.5">
              Type can't be changed after creating a post. Delete and create a new one instead.
            </p>
          )}
        </div>

        <FormField label="Title" error={errors.title}>
          <Input
            ref={titleRef}
            value={form.title}
            onChange={setField("title")}
            placeholder={isEvent ? "e.g. Pool party" : "e.g. Water shut-off Sat 9am–1pm"}
          />
        </FormField>

        <FormField label={isEvent ? "Description (optional)" : "Message"}>
          <Textarea
            rows={4}
            value={form.description}
            onChange={setField("description")}
            placeholder={
              isEvent
                ? "Details visible to residents in the portal."
                : "What do residents need to know?"
            }
          />
        </FormField>

        {isEvent && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <FormField label="Start date" error={errors.event_start}>
                <Input
                  type="date"
                  value={form.startDate}
                  onChange={setField("startDate")}
                />
              </FormField>
              <FormField label="Start time">
                <Input
                  type="time"
                  value={form.startTime}
                  onChange={setField("startTime")}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <FormField label="End date (optional)" error={errors.event_end}>
                <Input
                  type="date"
                  value={form.endDate}
                  onChange={setField("endDate")}
                />
              </FormField>
              <FormField label="End time (optional)">
                <Input
                  type="time"
                  value={form.endTime}
                  onChange={setField("endTime")}
                />
              </FormField>
            </div>

            <FormField label="Location (optional)">
              <Input
                value={form.location}
                onChange={setField("location")}
                placeholder="e.g. Pool deck"
              />
            </FormField>
          </>
        )}

        {isEdit && (
          <FormField label="Status">
            <Select value={form.status} onChange={setField("status")}>
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </Select>
          </FormField>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
          <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" isLoading={pending} disabled={pending}>
            {isEdit ? "Save changes" : "Create post"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
