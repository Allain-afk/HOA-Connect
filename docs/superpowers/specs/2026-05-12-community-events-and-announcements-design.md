# Community Events & Announcements — Design

**Status:** Approved for implementation
**Date:** 2026-05-12
**Owner:** dan@dnachavez.dev

## 1. Summary

Add an admin CMS for two related content types — **community events** (have a date/location) and **announcements** (have only a message) — and wire the resident portal to render both. The underlying Postgres table `community_events` already exists (migration 006) and the resident portal already queries it, but admins currently have no way to create, edit, cancel, or delete entries; the resident-side modal renders against an empty list.

The MVP scope:

- One database table (`community_events`) holding both kinds, discriminated by a new `kind` column.
- One admin page (`/admin/events`) using the existing `AdminMaintenanceList` pattern: filter strip + table on desktop, card list on mobile, a single create/edit modal.
- The resident portal modal becomes a two-section view (Announcements above, Upcoming Events below).
- Hard-delete is allowed but lives behind a confirm dialog; primary admin actions are Cancel and Archive (status changes).
- No fan-out notifications, cover images, RSVP, or recurring events. Those are explicitly deferred.

## 2. Scope decisions (from brainstorming)

| Decision | Value |
|---|---|
| Content types in scope | Events + Announcements |
| Data model | Single table with `kind` discriminator (`'event' | 'announcement'`) |
| Admin UX style | Dedicated `/admin/events` list page + create/edit modal |
| Resident UX | One modal with two sections (Announcements first, Upcoming Events below) |
| Resident visibility | Active items only; events also filtered to `event_start >= now` |
| Remove actions | Cancel + Archive (status changes), plus hard-delete behind confirm |
| Notifications on create | **Out** for MVP |
| Cover image / RSVP / capacity / recurring | **Out** for MVP |
| Table rename | **No** — table stays `community_events` to avoid migration churn; UI is rebranded |

## 3. Architecture

```
client/src/features/events/
├── useCommunityPosts.js     ← TanStack Query hooks
├── AdminPostsList.jsx       ← /admin/events page
└── PostFormModal.jsx        ← create/edit modal

client/src/components/layout/adminNavigation.js
└── add nav item: "Events & Announcements" (shortLabel "Bulletin")

client/src/router/index.jsx   ← register /admin/events route

client/src/features/resident-portal/ResidentPortal.jsx
├── replace events useQuery with usePortalCommunityPosts
└── replace events modal body with two-section layout

supabase/018_community_posts_extensions.sql  ← migration (see §4)
```

The mobile bottom nav (`MobileNav.jsx`) automatically picks the new nav item up via `ADMIN_NAV_ITEMS`. Since the primary mobile tabs are capped at four (Dashboard, Invoices, Residents, Payments), the new "Events & Announcements" entry lands in the **More** overflow next to Maintenance, Visitor Logs, and Guards.

## 4. Schema migration

New file: `supabase/018_community_posts_extensions.sql`

```sql
-- 1. Discriminator: 'event' vs 'announcement'
ALTER TABLE community_events
  ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'event'
    CHECK (kind IN ('event', 'announcement'));

-- Existing rows are events; the DEFAULT covers them — no backfill needed.

-- 2. Announcements have no date — make event_start nullable.
ALTER TABLE community_events
  ALTER COLUMN event_start DROP NOT NULL;

-- 3. But events still must have a start. Enforce via CHECK.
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

The existing RLS policies from migration 006 (`admin_community_events` for ALL access; `resident_hoa_events_read` for SELECT) and the existing `idx_community_events_hoa_start` index are reused as-is.

### Resulting table shape

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | unchanged |
| `hoa_id` | UUID FK | unchanged |
| `kind` | TEXT NOT NULL | **new** — `'event' | 'announcement'` |
| `title` | TEXT NOT NULL | unchanged |
| `description` | TEXT NULL | unchanged |
| `location` | TEXT NULL | events only by convention; not constrained |
| `event_start` | TIMESTAMPTZ | **was NOT NULL, now NULL allowed**; required when `kind='event'` via CHECK |
| `event_end` | TIMESTAMPTZ NULL | unchanged |
| `status` | TEXT NOT NULL | `'active' | 'cancelled' | 'archived'`, unchanged |
| `created_at` | TIMESTAMPTZ NOT NULL | unchanged |
| `updated_at` | TIMESTAMPTZ NOT NULL | **new** with trigger |

## 5. Data layer

`client/src/features/events/useCommunityPosts.js` exposes:

- `useCommunityPosts()` — admin-side full query. Filters out `archived` by default; admin UI can override with a "show archived" toggle. Sorted by `created_at DESC`.
- `usePortalCommunityPosts(hoaId, enabled)` — resident-side query, `status='active'` only. Returns mixed kinds; the portal splits them client-side. `enabled` flag matches the existing pattern of only running when the modal opens.
- `useCreatePost()` — insert via a `normalizeInput` helper that strips `event_start/event_end/location` when the payload is an announcement.
- `useUpdatePost()` — `update(id, patch)`. Same normalizer.
- `useDeletePost()` — hard delete by id. UI gates this behind a confirm dialog.

All mutations invalidate both `["community-posts"]` and `["portal-community-posts"]` so the resident view stays in sync without a manual refresh.

Conventions followed (verified against existing hooks):

- `useAuthStore((s) => s.profile?.hoa_id)` for tenancy scope
- TanStack Query keys as plain arrays, `invalidateQueries` on success
- Errors thrown; UI consumes via `mutation.error`/`query.error`
- Selected fields shared between admin and portal as a single `FIELDS` constant

## 6. Admin UX

### 6.1 Page layout (`AdminPostsList.jsx`)

Wraps `AppShell` with `title="Events & Announcements"` and a `+ New Post` button in the header actions. Body sequence:

1. **Filter strip** (flex-wrap):
   - Kind tabs: All / Events / Announcements
   - Status tabs: Active / Cancelled / Archived (each with count)
   - Tabs match the existing pill style from `AdminMaintenanceList`.
2. **Card list** (`sm:hidden`) — one card per post:
   - Top row: kind chip (🟢 EVENT / 📣 ANNOUNCEMENT) + status pill, right-aligned
   - Title + key meta (date for events, posted-on for announcements)
   - Truncated description (line-clamp-2)
   - Action row: `Edit`, `Cancel` / `Retract` (verb depends on kind), kebab `⋯` for Archive / Delete
3. **Table** (`hidden sm:block`) — columns:
   - Kind (badge) — always visible
   - Title — always visible
   - When — `md:` and up. Events show `event_start`; announcements show `created_at`.
   - Status — `sm:` and up
   - Actions — always visible (`Edit` + kebab)

Filtering uses local component state plus `useMemo` over the cached `useCommunityPosts()` result, matching `AdminMaintenanceList`.

### 6.2 Modal (`PostFormModal.jsx`)

Single component, opens for create OR edit (distinguished by an optional `post` prop).

- **Type toggle** (radio group): Event / Announcement. Editable in create mode; disabled in edit mode (switching kind on an existing row would silently null event-only fields and surprise the admin — easier to delete and recreate).
- **Common fields:** Title (required), Description (textarea, optional).
- **Event-only fields** (hidden when kind=announcement):
  - Starts at (date + time, required)
  - Ends at (date + time, optional, must be ≥ Starts)
  - Location (optional, free text)
- **Status select** (edit mode only): Active / Cancelled / Archived.
- **Footer:** Cancel + Save (mutation pending state).

Client-side validation rejects: empty title, event with empty start, event with end < start. Server-side CHECK constraint is the safety net.

### 6.3 Action semantics

| Verb | Storage | Visible to residents? |
|---|---|---|
| Edit | UPDATE selected fields | yes if active |
| Cancel (event) / Retract (announcement) | UPDATE `status='cancelled'` | no |
| Archive | UPDATE `status='archived'` | no |
| Delete (behind confirm) | DELETE row | n/a |

## 7. Resident UX

### 7.1 Snapshot card

Replace the existing "Community Events" snapshot card with:

- Title: **"Events & Announcements"**
- Subtitle: "Latest community news & dates"
- CTA button: **"View Events & News"** (replaces "View Upcoming Events" since the modal now mixes content types)

The card's open/close handler and modal trigger stay untouched.

### 7.2 Modal — two sections

When opened, render two sections in order:

1. **Announcements** — `kind='announcement'`, `status='active'`, sorted by `created_at DESC`.
2. **Upcoming Events** — `kind='event'`, `status='active'`, `event_start >= now`, sorted by `event_start ASC`.

Each section uses its current card style (rounded border + title + meta + body). Section headers are small uppercase labels with a leading icon (`📣` / `🗓️`).

Empty-state copy:
- Announcements empty: "No announcements right now."
- Upcoming events empty: "No upcoming events posted yet."
- **Both empty:** render a single unified "Nothing posted right now." block instead of two empty placeholders.

### 7.3 Filtering / sorting (client-side)

```js
const announcements = posts
  .filter(p => p.kind === "announcement" && p.status === "active")
  .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

const upcomingEvents = posts
  .filter(p => p.kind === "event" && p.status === "active"
            && new Date(p.event_start) >= new Date())
  .sort((a, b) => new Date(a.event_start) - new Date(b.event_start));
```

This deliberately runs in the browser so the same `usePortalCommunityPosts` query feeds both lists. The result set is capped at 50 posts per HOA, which is comfortably above any realistic load.

## 8. Verification checklist

The project ships without an automated test runner, so verification is migration-smoke + manual + lint, matching how every other feature here has shipped.

| # | Surface | Verify |
|---|---|---|
| 1 | Migration | `supabase db push` applies `018_community_posts_extensions.sql` cleanly; existing event rows remain queryable. `\d community_events` shows the new `kind` and `updated_at` columns. |
| 2 | Migration | Inserting an event with `event_start = NULL` is rejected by the CHECK constraint. |
| 3 | Migration | Inserting an announcement with `event_start = NULL` succeeds. |
| 4 | Migration | UPDATE on any row bumps `updated_at` to NOW(). |
| 5 | RLS | Admin (browser session) can SELECT/INSERT/UPDATE/DELETE rows for their own HOA only. |
| 6 | RLS | Resident (browser session) can SELECT but not INSERT/UPDATE/DELETE. |
| 7 | Hooks | Any admin mutation invalidates both `["community-posts"]` and `["portal-community-posts"]` so the resident view sees updates without a refresh. |
| 8 | Admin list | Kind × Status filter combinations produce the expected subset; counts in the tab pills match the filtered total. |
| 9 | Admin modal | Switching the kind toggle in create mode hides/shows event-only fields. Edit mode locks the kind toggle. |
| 10 | Admin modal | Validation rejects an event with no start; rejects an event with end < start. |
| 11 | Admin actions | Cancel/Retract → status='cancelled'; Archive → status='archived'; Delete removes the row after a `window.confirm`. |
| 12 | Resident card | Title reads "Events & Announcements"; button opens the modal. |
| 13 | Resident modal | Announcements sorted by `created_at DESC`; Upcoming Events sorted by `event_start ASC`. |
| 14 | Resident modal | Past events do not appear, even when `status='active'`. |
| 15 | Resident modal | When both sections are empty, the single "Nothing posted right now." block is rendered. |
| 16 | Mobile | Admin card list renders cleanly at <640px; modal scrolls without clipping; resident modal sections stack neatly. |
| 17 | Lint | `npx eslint <new + modified files>` is clean. |

## 9. Out of scope (deferred)

- Resident notifications on new post (would slot into `resident_notifications`)
- Cover images / hero media
- RSVP and capacity tracking
- Recurring events
- Renaming the `community_events` table to something kind-neutral
- Public/anonymous event sharing

## 10. Glossary

- **Post** — UI-level term for any row in `community_events`, whether event or announcement. The codebase uses "post" only in the hook/component names; the URL stays `/admin/events`, and the DB table stays `community_events`.
- **Kind** — `'event'` (has a date) vs `'announcement'` (no date).
- **Status** — `'active'` (visible to residents) / `'cancelled'` (was published, withdrawn) / `'archived'` (hidden everywhere).
