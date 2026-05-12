// Constants + pure helpers shared across the events feature.

export const KIND_EVENT = "event";
export const KIND_ANNOUNCEMENT = "announcement";

export const KIND_OPTIONS = [
  { value: KIND_EVENT,        label: "Event" },
  { value: KIND_ANNOUNCEMENT, label: "Announcement" },
];

export const STATUS_ACTIVE = "active";
export const STATUS_CANCELLED = "cancelled";
export const STATUS_ARCHIVED = "archived";

export const STATUS_OPTIONS = [
  { value: STATUS_ACTIVE,    label: "Active"    },
  { value: STATUS_CANCELLED, label: "Cancelled" },
  { value: STATUS_ARCHIVED,  label: "Archived"  },
];

// Tailwind class for the small kind chip. Co-located so the admin list, the
// modal, and the resident portal all render the chip the same way.
export const KIND_CHIP_CLASSES = {
  [KIND_EVENT]:        "bg-emerald-50 text-emerald-700 border-emerald-100",
  [KIND_ANNOUNCEMENT]: "bg-amber-50 text-amber-700 border-amber-100",
};

export const STATUS_PILL_CLASSES = {
  [STATUS_ACTIVE]:    "bg-blue-50 text-blue-700 border-blue-100",
  [STATUS_CANCELLED]: "bg-rose-50 text-rose-700 border-rose-100",
  [STATUS_ARCHIVED]:  "bg-slate-100 text-slate-600 border-slate-200",
};

// Verb used in the row actions and in the modal Cancel/Retract button.
// Announcements read better as "Retract"; events read as "Cancel".
export function cancelVerbFor(kind) {
  return kind === KIND_ANNOUNCEMENT ? "Retract" : "Cancel";
}

// Past-tense version for toast confirmations. Done as a separate helper to
// avoid string-concat hacks at the call site (which yielded "Cancelld" /
// "Retractd").
export function cancelPastTenseFor(kind) {
  return kind === KIND_ANNOUNCEMENT ? "Retracted" : "Cancelled";
}

// Combine a `YYYY-MM-DD` date string and `HH:MM` time string into an ISO
// timestamp that Postgres TIMESTAMPTZ accepts. We deliberately store the
// wall-clock value as-if-UTC (no timezone conversion): HOA events happen at
// a wall-clock time that doesn't shift with the viewer's timezone, and this
// gives an exact round-trip with splitDateTime regardless of the admin's
// timezone. Returns null when date is blank or the input is malformed.
export function combineDateTime(date, time) {
  if (!date) return null;
  const t = /^\d{2}:\d{2}$/.test(time ?? "") ? time : "00:00";
  // "YYYY-MM-DDTHH:MM:00Z" → parsed as UTC, stored as UTC, echoed back as UTC.
  const d = new Date(`${date}T${t}:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

// Inverse of combineDateTime. Reads the UTC components so the round-trip is
// exact regardless of the browser's timezone — combineDateTime stored a
// wall-clock value as-if-UTC, so we must read it back the same way.
// Returns { date: "YYYY-MM-DD", time: "HH:MM" } or empty strings.
export function splitDateTime(iso) {
  if (!iso) return { date: "", time: "" };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: "", time: "" };
  const pad = (n) => String(n).padStart(2, "0");
  return {
    date: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
    time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`,
  };
}

// Human-readable "when" cell for the admin table. Events show their start;
// announcements show their post date.
export function formatPostWhen(post) {
  const iso = post.kind === KIND_EVENT ? post.event_start : post.created_at;
  if (!iso) return "—";
  return new Date(iso).toLocaleString(undefined, {
    month:  "short",
    day:    "numeric",
    year:   "numeric",
    hour:   "numeric",
    minute: "2-digit",
  });
}

// Client-side form validation. Returns { ok: true } or
// { ok: false, errors: { field: "message" } } so the modal can render inline.
export function validatePostInput(input) {
  const errors = {};
  const title = (input.title ?? "").trim();
  if (!title) errors.title = "Title is required.";

  if (input.kind === KIND_EVENT) {
    if (!input.event_start) {
      errors.event_start = "Events need a start date and time.";
    } else if (input.event_end) {
      const start = new Date(input.event_start).getTime();
      const end = new Date(input.event_end).getTime();
      if (Number.isFinite(start) && Number.isFinite(end) && end < start) {
        errors.event_end = "End must be on or after start.";
      }
    }
  }
  return Object.keys(errors).length === 0
    ? { ok: true, errors: {} }
    : { ok: false, errors };
}
