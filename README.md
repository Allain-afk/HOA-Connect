# HOA-Connect - Financial Module MVP

A SaaS platform for Philippine Homeowners Associations to automate dues collection, track payments, and provide transparent financials.

**Stack:** React 18 + Vite 5 + Tailwind CSS v3 + Supabase (PostgreSQL + Auth + Realtime)

---

## Quick Start

### 1. Create a Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Choose a name such as `hoa-connect`, set a strong password, and select the Singapore region.

### 2. Configure the Database SQL
1. Setup your own Database e.g, Supabase.

### 3. Configure the Frontend Environment
```bash
cd client
cp .env.example .env
```

Fill in your Supabase credentials from Project Settings -> API:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 4. Create the Demo Admin User
1. Open Supabase Dashboard -> Authentication -> Users -> Add User.
2. Email: `admin@demo.com`
3. Password: `Demo1234!`
4. Open the `profiles` table and set the new user row to:
   - `role = admin`
   - `hoa_id = 00000000-0000-0000-0000-000000000001`

### 5. Deploy the Resident Access Function
Deploy [`supabase/functions/admin-provision-resident-access/index.ts`](./supabase/functions/admin-provision-resident-access/index.ts) so the Residents page can create test resident logins and return a one-time password without sending email.

```bash
supabase functions deploy admin-provision-resident-access --project-ref <your-project-ref> --no-verify-jwt
```

### 6. Enable Resident First-Login Password Setup
1. Run [`supabase/005_resident_first_login.sql`](./supabase/005_resident_first_login.sql) in SQL Editor for existing projects.
2. Deploy [`supabase/functions/resident-complete-first-login/index.ts`](./supabase/functions/resident-complete-first-login/index.ts).

```bash
supabase functions deploy resident-complete-first-login --project-ref <your-project-ref> --no-verify-jwt
```

### 7. Enable Resident Portal Actions
Run [`supabase/006_resident_portal_actions.sql`](./supabase/006_resident_portal_actions.sql) in SQL Editor to enable:
- Resident maintenance request submission
- Community events visibility in the resident portal

### 8. Enable Mock Online Payment Checkout
1. Run [`supabase/007_mock_online_payment_methods.sql`](./supabase/007_mock_online_payment_methods.sql) in SQL Editor.
2. Deploy [`supabase/functions/resident-mock-pay-invoice/index.ts`](./supabase/functions/resident-mock-pay-invoice/index.ts).

```bash
supabase functions deploy resident-mock-pay-invoice --project-ref <your-project-ref> --no-verify-jwt
```

### 9. Enable Resident Default Due Day
Run [`supabase/008_resident_default_due_day.sql`](./supabase/008_resident_default_due_day.sql) in SQL Editor.

### 10. Enable Resident In-App Notifications
Run [`supabase/009_resident_notifications.sql`](./supabase/009_resident_notifications.sql) in SQL Editor.

### 11. Enable Partial Payment Remaining-Balance Guard
Run [`supabase/010_payment_remaining_guard.sql`](./supabase/010_payment_remaining_guard.sql) in SQL Editor.

### 12. Run the Frontend
```bash
cd client
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

---

## Deploy to Vercel

The frontend is a Vite SPA in [`client/`](./client/). The Supabase backend (database + Edge Functions) is deployed separately via the Supabase CLI; Vercel only hosts the static client.

### One-time setup

1. **Import the repo** at [vercel.com/new](https://vercel.com/new).
2. **Set Root Directory to `client`** in the project's General settings — otherwise Vercel won't find `package.json`. The Framework Preset auto-detects as **Vite**.
3. **Environment Variables** (Project Settings -> Environment Variables, scope to Production + Preview):
   - `VITE_SUPABASE_URL` — your Supabase project URL.
   - `VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY` — the publishable (or legacy anon) key.
   - `VITE_PUBLIC_APP_URL` — the canonical production origin (e.g. `https://hoa-connect.vercel.app`). Used to build the QR-code payment links so they always point at production, even when generated from a preview deployment.
4. **Supabase CORS / Auth allowed URLs** — add the Vercel domain (`https://<your>.vercel.app`) to Supabase Auth -> URL Configuration so logins and Realtime work from production.
5. **Deploy Edge Functions** from your local machine (these don't run on Vercel):
   ```bash
   supabase functions deploy mock-pay-public --project-ref <ref> --no-verify-jwt
   supabase functions deploy resident-mock-pay-invoice --project-ref <ref> --no-verify-jwt
   supabase functions deploy admin-provision-resident-access --project-ref <ref> --no-verify-jwt
   supabase functions deploy resident-complete-first-login --project-ref <ref> --no-verify-jwt
   ```
6. **Run the migrations** (`supabase/0XX_*.sql`, including `011_invoice_payment_token.sql`) in the Supabase SQL editor before the first production deploy.

SPA routing (e.g. `/pay/:token` direct-loads from a QR scan) is handled by [`client/vercel.json`](./client/vercel.json), which rewrites non-API paths to `index.html`.

### Keep Supabase Alive (Vercel Cron)

Supabase pauses free-tier projects after 7 days with no PostgreSQL activity. To prevent pausing automatically:

1. **Run [`supabase/019_keepalive.sql`](./supabase/019_keepalive.sql)** once in the Supabase SQL Editor. This creates a single-row `public.keepalive` table and the `public.ping_keepalive()` RPC.
2. **Automatic daily schedule:** [`client/vercel.json`](./client/vercel.json) configures a daily Vercel Cron (`0 6 * * *` UTC) targeting [`client/api/keepalive.js`](./client/api/keepalive.js), which calls `ping_keepalive()` using your existing `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY` (or `VITE_SUPABASE_ANON_KEY`) environment variables.
3. **Optional `CRON_SECRET`:** Add `CRON_SECRET` in Vercel Project Settings -> Environment Variables so Vercel automatically sends `Authorization: Bearer <CRON_SECRET>` and rejects unauthenticated calls to `/api/keepalive`.
4. **Verify:** Visit `https://<your-domain>/api/keepalive` (if `CRON_SECRET` is unset) or check `last_pinged_at` and `ping_count` in the `public.keepalive` table in Supabase.

---

## Project Structure

```text
HOA-Connect/
|-- client/
|   `-- src/
|       |-- features/
|       |   |-- auth/
|       |   |-- dashboard/
|       |   |-- invoicing/
|       |   |-- residents/
|       |   |-- payments/
|       |   `-- resident-portal/
|       |-- components/
|       |   |-- ui/
|       |   `-- layout/
|       |-- lib/
|       `-- store/
`-- supabase/
    |-- 001_initial.sql
    |-- 002_seed.sql
    |-- 003_admin_owned_access.sql
    |-- 004_reset_preserve_admin.sql
    |-- 005_resident_first_login.sql
    |-- 006_resident_portal_actions.sql
    |-- 007_mock_online_payment_methods.sql
    |-- 008_resident_default_due_day.sql
    |-- 009_resident_notifications.sql
    |-- 010_payment_remaining_guard.sql
    `-- functions/
```

---

## Key Features

| Feature | Status |
|---|---|
| Admin login | Ready |
| Resident login with admin-created access | Ready |
| Financial dashboard | Ready |
| Invoice generation | Ready |
| Payment recording + auto-reconciliation | Ready |
| Resident management | Ready |
| Resident portal | Ready |
| Realtime dashboard updates | Ready |
| In-app balance due notifications | Ready |
| SMS and email notifications | Stub only |
| Payment gateway integration | Stub only |

---

## Resident Access (Testing)

- The admin clicks `Create Access` in the Residents page.
- The resident signs in with the saved resident email.
- A one-time 12-character alphanumeric password is shown in the admin modal.
- No invite email or notification email is sent in this testing flow.

---

## Fresh Reset

Use [`supabase/004_reset_preserve_admin.sql`](./supabase/004_reset_preserve_admin.sql) when you want to wipe residents, invoices, payments, notifications, audit history, and resident auth users while preserving HOA rows and admin accounts.

---

## Future Integration Points

### Payment Gateway
- `invoices.payment_url` stores the hosted payment link.
- `invoices.external_ref` stores the external gateway reference.

### Notifications
- `residents.phone` is already stored per resident.
- Notify now creates resident in-app balance due popups via realtime notifications.
- SMS/email transport in `useSendNotification()` is still a stub and can be replaced with Semaphore or Twilio later.

### Multi-tenancy (Phase 2)
- `hoa_id` already on all tables
- RLS policies already scoped to `hoa_id`
- Just need HOA registration flow + tenant routing
