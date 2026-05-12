# Community Events & Announcements Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an admin CMS for community events + announcements (single table, single page, single modal) and rewire the resident portal modal to render both kinds in one view.

**Architecture:** Single Postgres table `community_events` gains a `kind` discriminator (`'event' | 'announcement'`). Admin gets a `/admin/events` route mirroring the existing `AdminMaintenanceList` shape (filter strip + table + create/edit modal). Resident portal's existing events modal becomes two stacked sections (Announcements above, Upcoming Events below) backed by a shared TanStack query.

**Tech Stack:** React + Vite + Tailwind on the client; `@tanstack/react-query` for data; `@radix-ui/react-dialog` for modals (via `Modal.jsx`); Supabase (Postgres + RLS) on the server. No automated test runner — verification is migration smoke + manual + lint, matching every other feature in this repo.

**Spec:** `docs/superpowers/specs/2026-05-12-community-events-and-announcements-design.md`

---

## File Map

**New files (5):**

| Path | Responsibility |
|---|---|
| `supabase/018_community_posts_extensions.sql` | Migration: add `kind` discriminator + CHECK, drop NOT NULL on `event_start`, add `updated_at` + trigger, add `(hoa_id, kind, created_at DESC)` index |
| `client/src/features/events/useCommunityPosts.js` | TanStack Query hooks: `useCommunityPosts`, `usePortalCommunityPosts`, `useCreatePost`, `useUpdatePost`, `useDeletePost`; plus the shared `FIELDS` constant and `normalizeInput` helper |
| `client/src/features/events/AdminPostsList.jsx` | `/admin/events` page — filter strip + mobile card list (`sm:hidden`) + desktop table (`hidden sm:block`) + wires up modal open/close |
| `client/src/features/events/PostFormModal.jsx` | Create/edit modal — kind toggle, conditional event-only fields, validation, save/cancel |
| `client/src/features/events/eventPostHelpers.js` | Pure helpers for the shared bits: `KIND_OPTIONS`, `STATUS_OPTIONS`, `formatPostWhen`, `combineDateTime`, `splitDateTime`, `validatePostInput`. Kept separate so AdminPostsList, PostFormModal, and the resident modal can all import without duplication. |

**Modified files (3):**

| Path | Change |
|---|---|
| `client/src/components/layout/adminNavigation.js` | Append a new entry "Events & Announcements" (shortLabel "Bulletin") between Maintenance and Visitor Logs, with the `Megaphone` lucide icon |
| `client/src/router/index.jsx` | Register the `/admin/events` route, protected for `admin` role |
| `client/src/features/resident-portal/ResidentPortal.jsx` | Replace the inline `useQuery({queryKey: ["portal-events"], …})` block (~lines 285-300) with `usePortalCommunityPosts(hoaId, isEventsModalOpen)`; rebrand the Snapshot "Community Events" card (~lines 772-791) to "Events & Announcements" with the new CTA "View Events & News"; replace the modal body (~lines 1034-1070) with the two-section layout |

---

## Task 1: Add the schema migration

**Files:**
- Create: `supabase/018_community_posts_extensions.sql`

- [ ] **Step 1.1: Write the migration**

Create `supabase/018_community_posts_extensions.sql` with this exact content:

```sql
-- Community Events & Announcements — extend community_events for two content kinds.
-- Adds a `kind` discriminator, makes event_start nullable (announcements have no
-- date), keeps events constrained to having a start via CHECK, adds an updated_at
-- audit column with a trigger, and an index for the announcements feed.

-- 1. Discriminator: 'event' vs 'announcement'
ALTER TABLE community_events
  ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'event'
    CHECK (kind IN ('event', 'announcement'));

-- Existing rows are events; the DEFAULT covers them — no backfill needed.

-- 2. Announcements have no date — make event_start nullable.
ALTER TABLE community_events
  ALTER COLUMN event_start DROP NOT NULL;

-- 3. But events still must have a start. Enforce via CHECK.
--    (DROP first so this migration is idempotent on re-apply.)
ALTER TABLE community_events
  DROP CONSTRAINT IF EXISTS community_events_event_requires_start;
ALTER TABLE community_events
  ADD CONSTRAINT community_events_event_requires_start
    CHECK (kind <> 'event' OR event_start IS NOT NULL);

-- 4. Audit: updated_at column + trigger (matches maintenance_requests pattern).
ALTER TABLE community_events
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE OR REPLACE FUNCTION set_community_events_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_community_events_updated_at ON community_events;
CREATE TRIGGER trg_community_events_updated_at
  BEFORE UPDATE ON community_events
  FOR EACH ROW
  EXECUTE FUNCTION set_community_events_updated_at();

-- 5. Index for the announcements feed (recent-first by HOA + kind).
CREATE INDEX IF NOT EXISTS idx_community_events_hoa_kind_created
  ON community_events(hoa_id, kind, created_at DESC);
```

- [ ] **Step 1.2: Apply the migration to your local Supabase**

Run the SQL file against the local Supabase database. If you use the Supabase CLI:

```bash
supabase db reset            # if a clean re-seed is acceptable
# OR, to apply this one migration without resetting:
psql "$SUPABASE_DB_URL" -f supabase/018_community_posts_extensions.sql
```

Expected: each statement returns `ALTER TABLE` / `CREATE FUNCTION` / `CREATE TRIGGER` / `CREATE INDEX` without errors. No data loss in existing rows.

- [ ] **Step 1.3: Smoke-test the constraints**

Open the Supabase SQL editor (or `psql`) and run these in order, observing the expected result:

```sql
-- 1. Confirm new columns are present
\d community_events
-- Expect: columns include kind (text NOT NULL default 'event'), updated_at (timestamptz NOT NULL).

-- 2. Existing rows backfilled to kind='event'
SELECT COUNT(*) AS events_count
FROM community_events
WHERE kind = 'event';
-- Expect: equals the previous row count.

-- 3. Inserting an event with NULL start is rejected
INSERT INTO community_events (hoa_id, kind, title, event_start, status)
VALUES ((SELECT id FROM hoa LIMIT 1), 'event', 'should fail', NULL, 'active');
-- Expect: ERROR community_events_event_requires_start

-- 4. Inserting an announcement with NULL start is allowed
INSERT INTO community_events (hoa_id, kind, title, status)
VALUES ((SELECT id FROM hoa LIMIT 1), 'announcement', 'plan-smoke-test', 'active')
RETURNING id, kind, event_start, updated_at;
-- Expect: 1 row, event_start IS NULL.

-- 5. UPDATE bumps updated_at
UPDATE community_events SET title = title || ' ' WHERE title = 'plan-smoke-test '
  OR title = 'plan-smoke-test';
SELECT title, created_at, updated_at FROM community_events WHERE title LIKE 'plan-smoke-test%';
-- Expect: updated_at > created_at by a few seconds.

-- 6. Clean up
DELETE FROM community_events WHERE title LIKE 'plan-smoke-test%';
```

All six expectations must pass before continuing.

- [ ] **Step 1.4: Commit**

```bash
git add supabase/018_community_posts_extensions.sql
git commit -m "feat(db): extend community_events with kind, updated_at, and index

Migration 018: community_events now stores both events and
announcements via a kind discriminator; event_start is nullable
for announcements but a CHECK keeps it required for events; an
updated_at column + trigger matches the maintenance_requests
audit pattern; a (hoa_id, kind, created_at DESC) index supports
the resident announcements feed.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 2: Add the data-layer hooks

**Files:**
- Create: `client/src/features/events/useCommunityPosts.js`

- [ ] **Step 2.1: Create the feature directory and hook file**

Create `client/src/features/events/useCommunityPosts.js` with this exact content:

```js
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";

// Shared SELECT projection. Used by both admin and portal queries so we don't
// accidentally drift between callers when adding columns.
const FIELDS =
  "id, hoa_id, kind, title, description, location, event_start, event_end, status, created_at, updated_at";

const ADMIN_KEY = ["community-posts"];
const PORTAL_KEY = ["portal-community-posts"];

// ─── Admin: full list (no status filter at the query layer — UI filters). ──
// We pull all kinds + all statuses so the admin page's filter strip can show
// accurate counts for every tab including "Archived". Bounded at 500 rows.
export function useCommunityPosts() {
  const hoaId = useAuthStore((s) => s.profile?.hoa_id);
  return useQuery({
    queryKey: [...ADMIN_KEY, hoaId],
    enabled: !!hoaId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("community_events")
        .select(FIELDS)
        .eq("hoa_id", hoaId)
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data ?? [];
    },
  });
}

// ─── Resident portal: active posts only. Mixed kinds — the caller splits. ─
// `enabled` lets the portal lazy-fetch only when the modal opens, matching the
// existing pattern in ResidentPortal.
export function usePortalCommunityPosts(hoaId, enabled) {
  return useQuery({
    queryKey: [...PORTAL_KEY, hoaId],
    enabled: !!hoaId && !!enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("community_events")
        .select(FIELDS)
        .eq("hoa_id", hoaId)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });
}

// ─── Mutations. ────────────────────────────────────────────────────────────
export function useCreatePost() {
  const qc = useQueryClient();
  const hoaId = useAuthStore((s) => s.profile?.hoa_id);
  return useMutation({
    mutationFn: async (input) => {
      const payload = normalizeInput(input, hoaId);
      const { data, error } = await supabase
        .from("community_events")
        .insert(payload)
        .select(FIELDS)
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useUpdatePost() {
  const qc = useQueryClient();
  const hoaId = useAuthStore((s) => s.profile?.hoa_id);
  return useMutation({
    mutationFn: async ({ id, patch }) => {
      const payload = normalizeInput(patch, hoaId, { partial: true });
      const { data, error } = await supabase
        .from("community_events")
        .update(payload)
        .eq("id", id)
        .select(FIELDS)
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useDeletePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from("community_events").delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: () => invalidateAll(qc),
  });
}

function invalidateAll(qc) {
  qc.invalidateQueries({ queryKey: ADMIN_KEY });
  qc.invalidateQueries({ queryKey: PORTAL_KEY });
}

// ─── Helpers exported for test/UI reuse. ───────────────────────────────────
// normalizeInput strips event-only fields when the post is an announcement,
// trims strings, and folds empties to null. With `partial: true` (used by
// useUpdatePost) only the fields the caller actually supplied are emitted.
export function normalizeInput(input, hoaId, { partial = false } = {}) {
  const out = {};
  if (!partial) out.hoa_id = hoaId;

  if (input.kind !== undefined) out.kind = input.kind;
  if (input.title !== undefined) out.title = input.title.trim();
  if (input.description !== undefined) {
    const trimmed = input.description?.trim();
    out.description = trimmed ? trimmed : null;
  }
  if (input.status !== undefined) out.status = input.status;

  // Event-only fields. If kind is explicitly "announcement", force null.
  const isAnnouncement = input.kind === "announcement";
  if (isAnnouncement) {
    out.location = null;
    out.event_start = null;
    out.event_end = null;
  } else {
    if (input.location !== undefined) {
      const trimmed = input.location?.trim();
      out.location = trimmed ? trimmed : null;
    }
    if (input.event_start !== undefined) out.event_start = input.event_start || null;
    if (input.event_end !== undefined) out.event_end = input.event_end || null;
  }
  return out;
}

export { FIELDS };
```

- [ ] **Step 2.2: Lint the new hook file**

Run from the `client/` directory:

```bash
cd client
npx eslint src/features/events/useCommunityPosts.js
```

Expected: no errors. (Pre-existing `cn` warning in `Topbar.jsx` is unrelated and ignored.)

- [ ] **Step 2.3: Commit**

```bash
git add client/src/features/events/useCommunityPosts.js
git commit -m "feat(events): add TanStack hooks for community posts

Hooks for the new Community Events & Announcements CMS:
  useCommunityPosts        — admin list (active + cancelled, hides archived)
  usePortalCommunityPosts  — resident-facing, active only, modal-gated
  useCreatePost / useUpdatePost / useDeletePost
  normalizeInput helper    — strips event-only fields for announcements

All mutations invalidate both admin and portal query keys so resident
views see admin edits without a manual refresh.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 3: Add the shared helpers module

**Files:**
- Create: `client/src/features/events/eventPostHelpers.js`

This file holds the constants + small pure functions reused by the admin page, the modal, and (in Task 7) the resident portal. Keeping them out of the hook file and the component files avoids cross-imports between view components.

- [ ] **Step 3.1: Create the helpers file**

Create `client/src/features/events/eventPostHelpers.js` with this exact content:

```js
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
```

- [ ] **Step 3.2: Lint**

```bash
cd client
npx eslint src/features/events/eventPostHelpers.js
```

Expected: clean.

- [ ] **Step 3.3: Commit**

```bash
git add client/src/features/events/eventPostHelpers.js
git commit -m "feat(events): shared helpers + constants for posts feature

KIND_OPTIONS / STATUS_OPTIONS, kind/status visual class maps,
combineDateTime + splitDateTime for the create/edit modal, a
formatPostWhen helper for the admin 'When' column, and a
validatePostInput pure function that the modal and the hook
share to enforce title/event_start/event_end rules.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 4: Build the create/edit modal

**Files:**
- Create: `client/src/features/events/PostFormModal.jsx`

- [ ] **Step 4.1: Create the modal component**

Create `client/src/features/events/PostFormModal.jsx` with this exact content:

```jsx
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Modal } from "../../components/ui/Modal";
import { Button } from "../../components/ui/Button";
import { Input, Select, Textarea, FormField } from "../../components/ui/Form";
import { useCreatePost, useUpdatePost } from "./useCommunityPosts";
import {
  KIND_EVENT,
  KIND_ANNOUNCEMENT,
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

  // Reset state whenever the modal opens for a different post (or for create).
  useEffect(() => {
    if (open) {
      setForm(initialFormState(post));
      setErrors({});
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
        toast.success("Post updated");
      } else {
        await create.mutateAsync(candidate);
        toast.success("Post created");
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
            value={form.title}
            onChange={setField("title")}
            placeholder={isEvent ? "e.g. Pool party" : "e.g. Water shut-off Sat 9am–1pm"}
            autoFocus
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
```

- [ ] **Step 4.2: Lint**

```bash
cd client
npx eslint src/features/events/PostFormModal.jsx
```

Expected: clean.

- [ ] **Step 4.3: Commit**

```bash
git add client/src/features/events/PostFormModal.jsx
git commit -m "feat(events): add PostFormModal for create + edit

Single modal handles both kinds via the kind toggle (disabled in
edit mode to avoid silently nulling event-only fields). Validates
client-side via validatePostInput; surfaces FormField errors
inline. Mutations come from useCreatePost/useUpdatePost and the
parent invalidates the resident-portal query automatically.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 5: Build the admin list page

**Files:**
- Create: `client/src/features/events/AdminPostsList.jsx`

- [ ] **Step 5.1: Create the page component**

Create `client/src/features/events/AdminPostsList.jsx` with this exact content:

```jsx
import { useMemo, useState } from "react";
import { Plus, Megaphone, Calendar, MoreHorizontal, Pencil, Trash2, Archive, Ban } from "lucide-react";
import { toast } from "sonner";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { AppShell } from "../../components/layout/AppShell";
import { Card, CardContent } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import {
  EmptyState,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/Table";
import { cn } from "../../lib/utils";
import {
  useCommunityPosts,
  useUpdatePost,
  useDeletePost,
} from "./useCommunityPosts";
import {
  KIND_EVENT,
  KIND_ANNOUNCEMENT,
  STATUS_ACTIVE,
  STATUS_CANCELLED,
  STATUS_ARCHIVED,
  KIND_CHIP_CLASSES,
  STATUS_PILL_CLASSES,
  formatPostWhen,
  cancelVerbFor,
} from "./eventPostHelpers";
import { PostFormModal } from "./PostFormModal";

const KIND_TABS = [
  { value: "all",                label: "All"           },
  { value: KIND_EVENT,           label: "Events"        },
  { value: KIND_ANNOUNCEMENT,    label: "Announcements" },
];

const STATUS_TABS = [
  { value: "all",              label: "All"       },
  { value: STATUS_ACTIVE,      label: "Active"    },
  { value: STATUS_CANCELLED,   label: "Cancelled" },
  { value: STATUS_ARCHIVED,    label: "Archived"  },
];

function KindChip({ kind }) {
  const Icon = kind === KIND_EVENT ? Calendar : Megaphone;
  const label = kind === KIND_EVENT ? "Event" : "Announcement";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
        KIND_CHIP_CLASSES[kind]
      )}
    >
      <Icon className="h-3 w-3" />
      {label}
    </span>
  );
}

function StatusPill({ status }) {
  const label = status === STATUS_ACTIVE ? "Active" : status === STATUS_CANCELLED ? "Cancelled" : "Archived";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
        STATUS_PILL_CLASSES[status]
      )}
    >
      {label}
    </span>
  );
}

export default function AdminPostsList() {
  const { data: posts = [], isLoading, error } = useCommunityPosts();
  const update = useUpdatePost();
  const remove = useDeletePost();

  const [kindFilter, setKindFilter]     = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [editTarget, setEditTarget]     = useState(null);     // null = closed; object = edit; "new" = create
  const isModalOpen = editTarget !== null;

  const filtered = useMemo(() => {
    return posts.filter((p) => {
      if (kindFilter !== "all" && p.kind !== kindFilter) return false;
      if (statusFilter === "all") {
        // 'All' inside the page still hides archived (matches the query default).
        return p.status !== STATUS_ARCHIVED;
      }
      return p.status === statusFilter;
    });
  }, [posts, kindFilter, statusFilter]);

  const counts = useMemo(() => {
    const c = {
      kind:   { all: 0, [KIND_EVENT]: 0, [KIND_ANNOUNCEMENT]: 0 },
      status: { all: 0, [STATUS_ACTIVE]: 0, [STATUS_CANCELLED]: 0, [STATUS_ARCHIVED]: 0 },
    };
    posts.forEach((p) => {
      c.kind.all += 1;
      c.kind[p.kind] = (c.kind[p.kind] ?? 0) + 1;
      c.status.all += 1;
      c.status[p.status] = (c.status[p.status] ?? 0) + 1;
    });
    return c;
  }, [posts]);

  async function setStatus(post, nextStatus) {
    try {
      await update.mutateAsync({ id: post.id, patch: { kind: post.kind, status: nextStatus } });
      toast.success(
        nextStatus === STATUS_CANCELLED
          ? `${cancelVerbFor(post.kind)}d`
          : nextStatus === STATUS_ARCHIVED
            ? "Archived"
            : "Reactivated"
      );
    } catch (err) {
      toast.error("Could not update post", { description: err.message });
    }
  }

  async function hardDelete(post) {
    if (!window.confirm(`Permanently delete "${post.title}"? This cannot be undone.`)) return;
    try {
      await remove.mutateAsync(post.id);
      toast.success("Post deleted");
    } catch (err) {
      toast.error("Could not delete post", { description: err.message });
    }
  }

  const headerActions = (
    <Button size="sm" onClick={() => setEditTarget("new")}>
      <Plus className="h-4 w-4" />
      New Post
    </Button>
  );

  return (
    <AppShell
      title="Events & Announcements"
      subtitle="Post community events and announcements visible to residents in the portal."
      actions={headerActions}
    >
      <div className="space-y-4">
        {/* Kind filter strip */}
        <div className="flex flex-wrap items-center gap-2">
          {KIND_TABS.map((tab) => {
            const active = kindFilter === tab.value;
            const count = counts.kind[tab.value] ?? 0;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setKindFilter(tab.value)}
                className={cn(
                  "inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all",
                  active
                    ? "bg-primary-600 text-white border-primary-600 shadow-blue-sm"
                    : "bg-white text-muted-foreground border-border hover:border-primary-200 hover:text-foreground"
                )}
              >
                {tab.label}
                <span className={cn("rounded-full px-1.5 py-px text-[10px] font-semibold", active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600")}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Status filter strip */}
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            const count = counts.status[tab.value] ?? 0;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={cn(
                  "inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-medium border transition-all",
                  active
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-muted-foreground border-border hover:border-slate-300"
                )}
              >
                {tab.label}
                <span className={cn("rounded-full px-1.5 py-px text-[10px] font-semibold", active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600")}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Body — loading / error / empty / list */}
        {isLoading ? (
          <Card className="overflow-hidden border-primary-100/60 shadow-sm">
            <CardContent className="space-y-3 p-5">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-lg" />
              ))}
            </CardContent>
          </Card>
        ) : error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <p className="font-semibold">Could not load posts</p>
            <p className="mt-1 text-xs">{error.message}</p>
          </div>
        ) : filtered.length === 0 ? (
          <Card className="border-primary-100/60 shadow-sm">
            <CardContent className="p-0">
              <EmptyState
                icon={Megaphone}
                title="Nothing posted yet"
                description='Click "New Post" to add an event or announcement.'
              />
            </CardContent>
          </Card>
        ) : (
          <>
            {/* MOBILE card list */}
            <div className="space-y-3 sm:hidden">
              {filtered.map((p) => (
                <Card key={p.id} className="overflow-hidden border-primary-100/60 shadow-sm">
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <KindChip kind={p.kind} />
                      <StatusPill status={p.status} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{p.title}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{formatPostWhen(p)}{p.kind === KIND_EVENT && p.location ? ` · ${p.location}` : ""}</p>
                      {p.description && (
                        <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{p.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 border-t border-primary-100/50 pt-3">
                      <Button size="sm" variant="blue-soft" className="h-8 flex-1" onClick={() => setEditTarget(p)}>
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </Button>
                      {p.status === STATUS_ACTIVE && (
                        <Button size="sm" variant="outline" className="h-8 flex-1" onClick={() => setStatus(p, STATUS_CANCELLED)}>
                          <Ban className="h-3.5 w-3.5" /> {cancelVerbFor(p.kind)}
                        </Button>
                      )}
                      <PostKebab post={p} onArchive={() => setStatus(p, STATUS_ARCHIVED)} onDelete={() => hardDelete(p)} />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* DESKTOP table */}
            <Card className="hidden overflow-hidden border-primary-100/60 shadow-sm sm:block">
              <CardContent className="p-0">
                <Table>
                  <TableHeader className="bg-primary-50/50">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="pl-6 font-semibold text-primary-800">Kind</TableHead>
                      <TableHead className="font-semibold text-primary-800">Title</TableHead>
                      <TableHead className="hidden font-semibold text-primary-800 md:table-cell">When</TableHead>
                      <TableHead className="font-semibold text-primary-800">Status</TableHead>
                      <TableHead className="pr-6 text-right font-semibold text-primary-800">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((p) => (
                      <TableRow key={p.id} className="hover:bg-primary-50/30">
                        <TableCell className="pl-6"><KindChip kind={p.kind} /></TableCell>
                        <TableCell>
                          <p className="font-medium text-foreground">{p.title}</p>
                          {p.kind === KIND_EVENT && p.location && (
                            <p className="text-xs text-muted-foreground mt-0.5">{p.location}</p>
                          )}
                        </TableCell>
                        <TableCell className="hidden whitespace-nowrap text-xs text-muted-foreground md:table-cell">
                          {formatPostWhen(p)}
                        </TableCell>
                        <TableCell><StatusPill status={p.status} /></TableCell>
                        <TableCell className="pr-6 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button size="sm" variant="blue-soft" className="h-7" onClick={() => setEditTarget(p)}>
                              Edit
                            </Button>
                            {p.status === STATUS_ACTIVE && (
                              <Button size="sm" variant="outline" className="h-7" onClick={() => setStatus(p, STATUS_CANCELLED)}>
                                {cancelVerbFor(p.kind)}
                              </Button>
                            )}
                            <PostKebab post={p} onArchive={() => setStatus(p, STATUS_ARCHIVED)} onDelete={() => hardDelete(p)} />
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      <PostFormModal
        open={isModalOpen}
        onClose={() => setEditTarget(null)}
        post={editTarget === "new" ? null : editTarget}
      />
    </AppShell>
  );
}

function PostKebab({ post, onArchive, onDelete }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button
          size="sm"
          variant="ghost"
          className="h-7 w-7 p-0 text-muted-foreground hover:bg-slate-100"
          title="More actions"
        >
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-[0_24px_80px_rgba(15,23,42,0.12)]"
        >
          {post.status !== "archived" && (
            <DropdownMenu.Item
              onSelect={onArchive}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 outline-none transition-colors hover:bg-slate-50 focus:bg-slate-50"
            >
              <Archive className="h-4 w-4" /> Archive
            </DropdownMenu.Item>
          )}
          <DropdownMenu.Item
            onSelect={onDelete}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-rose-600 outline-none transition-colors hover:bg-rose-50 focus:bg-rose-50"
          >
            <Trash2 className="h-4 w-4" /> Delete…
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
```

- [ ] **Step 5.2: Lint**

```bash
cd client
npx eslint src/features/events/AdminPostsList.jsx
```

Expected: clean.

- [ ] **Step 5.3: Commit**

```bash
git add client/src/features/events/AdminPostsList.jsx
git commit -m "feat(events): add /admin/events list page

Mirrors AdminMaintenanceList: filter strip with kind + status tabs
and counts, mobile card list, desktop table. Row actions are Edit,
Cancel/Retract (verb depends on kind), and a kebab for Archive +
Delete (with window.confirm). Header CTA opens PostFormModal in
create mode.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 6: Wire the new route and nav item

**Files:**
- Modify: `client/src/components/layout/adminNavigation.js`
- Modify: `client/src/router/index.jsx`

- [ ] **Step 6.1: Add the nav item**

In `client/src/components/layout/adminNavigation.js`, modify the lucide-react import (add `Megaphone`) and insert one entry into `ADMIN_NAV_ITEMS` between the Maintenance and Visitor Logs entries.

**Before** (lines 1-10):

```js
import {
  ClipboardList,
  CreditCard,
  FileText,
  LayoutDashboard,
  Search,
  UserCog,
  Users,
  Wrench,
} from "lucide-react";
```

**After:**

```js
import {
  ClipboardList,
  CreditCard,
  FileText,
  LayoutDashboard,
  Megaphone,
  Search,
  UserCog,
  Users,
  Wrench,
} from "lucide-react";
```

Then in the same file, find the Maintenance entry (`label: "Maintenance"`) and insert the Events item directly AFTER its closing `},` and BEFORE the `Visitor Logs` entry:

```js
  {
    label: "Events & Announcements",
    shortLabel: "Bulletin",
    description: "Post community events and announcements visible to residents",
    icon: Megaphone,
    to: "/admin/events",
  },
```

Save the file.

- [ ] **Step 6.2: Register the route**

In `client/src/router/index.jsx`:

**Add the import** alongside the other feature imports (e.g. after the `AdminMaintenanceList` line):

```js
import AdminPostsList from "../features/events/AdminPostsList";
```

**Add the route** inside the routes array, right after the `/admin/maintenance` route entry:

```js
  {
    path: "/admin/events",
    element: <ProtectedRoute requiredRole="admin"><AdminPostsList /></ProtectedRoute>,
  },
```

Save the file.

- [ ] **Step 6.3: Lint the modified files**

```bash
cd client
npx eslint src/components/layout/adminNavigation.js src/router/index.jsx
```

Expected: clean.

- [ ] **Step 6.4: Manual smoke test**

Start the dev server (`npm run dev` from `client/`), log in as an admin, and verify:

1. Sidebar shows a new "Events & Announcements" item with a megaphone icon between Maintenance and Visitor Logs.
2. Clicking it routes to `/admin/events` and renders the empty state (no posts yet).
3. The mobile bottom nav's "More" overflow lists "Bulletin" alongside Requests / Audit / Guards.
4. The "+ New Post" button opens the create modal.
5. Switching the Type toggle between Event and Announcement shows/hides the date/time/location fields.
6. Submitting an Event without a start date shows the inline "Events need a start date and time." error.
7. Submitting a valid Event creates a row; toast shows; row appears in the list.
8. Editing the row works; the Type toggle is disabled with the helper text.
9. Clicking "Cancel" / "Retract" sets the row's status to Cancelled.
10. The kebab → Archive sets status to Archived (and the row disappears from the default filter).
11. The kebab → Delete prompts `window.confirm`, then removes the row.

- [ ] **Step 6.5: Commit**

```bash
git add client/src/components/layout/adminNavigation.js client/src/router/index.jsx
git commit -m "feat(events): wire /admin/events route + nav item

Adds 'Events & Announcements' to the admin sidebar (between
Maintenance and Visitor Logs) using the Megaphone icon and a
'Bulletin' shortLabel for the mobile bottom-nav 'More' overflow.
Registers the /admin/events route under the admin ProtectedRoute.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 7: Refactor the resident portal modal to two sections

**Files:**
- Modify: `client/src/features/resident-portal/ResidentPortal.jsx`

Three edits in the same file: (a) the inline `useQuery` block for `community_events`, (b) the Snapshot "Community Events" card, (c) the modal body.

- [ ] **Step 7.1: Replace the inline events query**

Open `client/src/features/resident-portal/ResidentPortal.jsx`. Find the import section and add this line alongside the other feature-hook imports (near `useResidentMaintenanceRequests`):

```js
import { usePortalCommunityPosts } from "../events/useCommunityPosts";
import {
  KIND_EVENT,
  KIND_ANNOUNCEMENT,
  STATUS_ACTIVE,
} from "../events/eventPostHelpers";
import { Megaphone, Calendar } from "lucide-react";
```

(Some of these icons may already be imported — merge into the existing `lucide-react` import line instead of adding a duplicate.)

Locate the existing block (around lines 285-300):

```js
const events = useQuery({
  queryKey: ["portal-events", resident.data?.hoa_id],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("community_events")
      .select("id, title, description, location, event_start, event_end, status")
      .eq("hoa_id", resident.data.hoa_id)
      .eq("status", "active")
      .order("event_start", { ascending: true })
      .limit(20);

    if (error) throw error;
    return data ?? [];
  },
  enabled: !!resident.data?.hoa_id && isEventsModalOpen,
});
```

Replace the entire block with:

```js
const events = usePortalCommunityPosts(resident.data?.hoa_id, isEventsModalOpen);
```

Then locate the `upcomingEvents` derivation (currently `const upcomingEvents = events.data ?? [];`) and replace it with the two-list split:

```js
const portalPosts = events.data ?? [];
const announcements = useMemo(() => {
  return portalPosts
    .filter((p) => p.kind === KIND_ANNOUNCEMENT && p.status === STATUS_ACTIVE)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}, [portalPosts]);
const upcomingEvents = useMemo(() => {
  const now = new Date();
  return portalPosts
    .filter((p) => p.kind === KIND_EVENT && p.status === STATUS_ACTIVE && p.event_start && new Date(p.event_start) >= now)
    .sort((a, b) => new Date(a.event_start) - new Date(b.event_start));
}, [portalPosts]);
```

(`useMemo` and `useState` are already imported in this file — no extra import needed. If `useMemo` is not yet imported, add it to the existing `import { ... } from "react"` line.)

- [ ] **Step 7.2: Rebrand the Snapshot card**

In the same file, locate the Community Events Snapshot block (around lines 772-791) and change three things:

1. Replace the `<h4>` text "Community Events" with **"Events & Announcements"**.
2. Replace the subtitle text "Board meetings & gatherings" with **"Latest community news & dates"**.
3. Replace the Button label "View Upcoming Events" with **"View Events & News"**.

The surrounding wrapper, classes, and icon stay exactly as-is.

- [ ] **Step 7.3: Replace the modal body**

Locate the existing Community Events modal body (around lines 1034-1070, inside `<Modal open={isEventsModalOpen} ...>`). Replace the entire `<div className="space-y-3"> ... </div>` block with this two-section layout:

```jsx
<div className="space-y-5">
  {events.isLoading ? (
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-4 text-sm text-slate-600">
      Loading posts…
    </div>
  ) : events.error ? (
    <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-4 text-sm text-red-700">
      {events.error.message ?? "Could not load posts."}
    </div>
  ) : announcements.length === 0 && upcomingEvents.length === 0 ? (
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-6 text-center text-sm text-slate-600">
      Nothing posted right now.
    </div>
  ) : (
    <>
      <section>
        <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-700">
          <Megaphone className="h-3 w-3" />
          Announcements
        </p>
        {announcements.length === 0 ? (
          <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-500">
            No announcements right now.
          </p>
        ) : (
          <div className="space-y-2">
            {announcements.map((post) => (
              <div key={post.id} className="rounded-xl border border-amber-100 bg-amber-50/40 px-4 py-3">
                <p className="text-sm font-bold text-slate-900">{post.title}</p>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                  posted {formatDateTime(post.created_at)}
                </p>
                {post.description && (
                  <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{post.description}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700">
          <Calendar className="h-3 w-3" />
          Upcoming Events
        </p>
        {upcomingEvents.length === 0 ? (
          <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-500">
            No upcoming events posted yet.
          </p>
        ) : (
          <div className="space-y-2">
            {upcomingEvents.map((post) => (
              <div key={post.id} className="rounded-xl border border-emerald-100 bg-emerald-50/40 px-4 py-3">
                <p className="text-sm font-bold text-slate-900">{post.title}</p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">
                  {formatDateTime(post.event_start)}
                  {post.event_end ? ` – ${formatDateTime(post.event_end)}` : ""}
                </p>
                {post.location && (
                  <p className="mt-1 text-xs font-medium text-blue-700">Location: {post.location}</p>
                )}
                {post.description && (
                  <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{post.description}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  )}

  <Button type="button" variant="outline" className="mt-2 w-full" onClick={() => setIsEventsModalOpen(false)}>
    Close
  </Button>
</div>
```

`formatDateTime` is already imported and used elsewhere in this file (no new import needed).

- [ ] **Step 7.4: Lint**

```bash
cd client
npx eslint src/features/resident-portal/ResidentPortal.jsx
```

Expected: clean (or, at worst, a pre-existing unrelated warning — do NOT introduce new ones).

- [ ] **Step 7.5: Manual end-to-end smoke test**

With the dev server running:

1. **As admin:** create three posts — an event in the future, an event in the past (set start date to last week), and an announcement.
2. **As resident:** open the portal, click "View Events & News".
3. Expected: Announcements section shows the announcement; Upcoming Events shows only the future event; the past event is not rendered.
4. Cancel/Retract one item as admin (no refresh on resident).
5. Resident view: re-open the modal — the cancelled item is gone from both sections without a manual refresh (cache invalidation working).
6. Archive a different post as admin: same expectation — disappears from resident view.
7. Delete the announcement: same expectation.
8. With all posts archived/deleted/cancelled, the modal shows the unified "Nothing posted right now." block.
9. Open the modal on a phone-width viewport (<400px): sections stack cleanly, cards don't overflow, the Close button is full-width and reachable above the keyboard.

- [ ] **Step 7.6: Commit**

```bash
git add client/src/features/resident-portal/ResidentPortal.jsx
git commit -m "feat(events): rewire resident portal to render announcements + events

Replaces the inline community_events useQuery with the shared
usePortalCommunityPosts hook so admin mutations invalidate the
resident view automatically. The Snapshot card is rebranded
'Events & Announcements' and the modal body becomes two stacked
sections (Announcements above, Upcoming Events below) with a
unified empty state when both lists are empty.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 8: Verification checklist

Run the full spec §8 checklist as a single pass and check off each item. None of these should require new code — they're confirmation that the prior tasks are wired correctly.

- [ ] **Step 8.1: Migration**

Re-confirm the four migration smoke tests from Task 1 Step 1.3 still pass against the current DB state. Expected: all six SQL expectations still match.

- [ ] **Step 8.2: RLS**

In two browser sessions (admin + resident), confirm:

- Admin can create/edit/cancel/archive/delete posts from `/admin/events`.
- Resident can open the portal modal and see active posts but does NOT see an admin UI, and direct Supabase calls from the browser dev console as resident return 0 rows for INSERT/UPDATE/DELETE attempts on `community_events`.

- [ ] **Step 8.3: Hooks**

With both sessions open side-by-side, perform an admin mutation and confirm the resident modal reflects the change WITHOUT a manual page reload (the modal-open query is gated, so this verifies on next open).

- [ ] **Step 8.4: Admin list combinations**

Exercise every (kind × status) filter combination. The displayed list should match what's visible to humans + the counts in both filter strips should match what's in the underlying table.

- [ ] **Step 8.5: Admin modal validation**

In create mode:

- Submit empty title → blocked, "Title is required." inline.
- Choose Event, blank start → blocked, "Events need a start date and time." inline.
- Choose Event, set start = today 5pm, end = today 4pm → blocked, "End must be on or after start." inline.
- Switch to Announcement → date/time/location fields hidden; submitting with just a title succeeds.

In edit mode: the Type toggle is disabled and shows the explanatory helper text.

- [ ] **Step 8.6: Admin actions**

For one row of each kind, walk through Edit → Cancel/Retract → Archive → Delete. Confirm the status column updates and the row eventually disappears.

- [ ] **Step 8.7: Resident card + modal**

Card title reads "Events & Announcements"; button label reads "View Events & News"; modal opens to two clearly labeled sections; past events do not appear even when their status is still 'active'.

- [ ] **Step 8.8: Mobile**

At a <400px viewport (browser dev-tools): admin card list cards stack correctly; modal scrolls; resident modal sections stack cleanly without horizontal overflow.

- [ ] **Step 8.9: Final lint sweep**

```bash
cd client
npx eslint \
  src/features/events/useCommunityPosts.js \
  src/features/events/eventPostHelpers.js \
  src/features/events/PostFormModal.jsx \
  src/features/events/AdminPostsList.jsx \
  src/components/layout/adminNavigation.js \
  src/router/index.jsx \
  src/features/resident-portal/ResidentPortal.jsx
```

Expected: no new errors. Any pre-existing warnings (like the unused `cn` in `Topbar.jsx`) are unrelated and acceptable.

- [ ] **Step 8.10: Final commit (housekeeping only)**

If §8 surfaces anything to fix, do those fixes in a single trailing commit titled `chore(events): post-verification fixes`. Otherwise nothing to commit here — the feature is shipped.
