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

// Combine a `YYYY-MM-DD` date string and `HH:MM` time string into an ISO
// timestamp that Postgres TIMESTAMPTZ accepts. Returns null if either piece is
// blank (caller should treat that as "not set").
export function combineDateTime(date, time) {
  if (!date) return null;
  const t = time && time.length >= 4 ? time : "00:00";
  // new Date interprets the local string in the browser's timezone, then
  // toISOString converts to UTC. Both ends use the same util so display
  // formatting (Intl.DateTimeFormat) round-trips cleanly.
  const d = new Date(`${date}T${t}`);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

// Inverse of combineDateTime — for filling in the form fields when editing.
// Returns { date: "YYYY-MM-DD", time: "HH:MM" } or empty strings.
export function splitDateTime(iso) {
  if (!iso) return { date: "", time: "" };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: "", time: "" };
  const pad = (n) => String(n).padStart(2, "0");
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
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
