# HOA-Connect — Financial Module MVP

A SaaS platform for Philippine Homeowners Associations to automate dues collection, track payments, and provide transparent financials.

**Stack:** React 18 + Vite 5 + Tailwind CSS v3 + Supabase (PostgreSQL + Auth + Realtime)

---

## Quick Start

### 1. Create a Supabase Project
1. Go to [supabase.com](https://supabase.com) → New Project
2. Choose a name (e.g., `hoa-connect`), set a strong password, select Singapore region

### 2. Run the Database Schema
1. In Supabase Dashboard → **SQL Editor** → New Query
2. Paste the contents of [`supabase/001_initial.sql`](./supabase/001_initial.sql) → **Run**
3. Paste the contents of [`supabase/002_seed.sql`](./supabase/002_seed.sql) → **Run**

### 3. Configure Environment
```bash
cd client
cp .env.example .env
```
Fill in your Supabase credentials from Dashboard → Project Settings → API:
```
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 4. Create Demo Admin User
1. Supabase Dashboard → **Authentication** → **Users** → **Add User**
2. Email: `admin@demo.com`, Password: `Demo1234!`
3. Go to **Table Editor** → `profiles` → find the new user row
4. Set: `role = admin`, `hoa_id = 00000000-0000-0000-0000-000000000001`

### 5. Run the Frontend
```bash
cd client
npm run dev
```
Open [http://localhost:5173](http://localhost:5173)

---

## Project Structure

```
HOA-Connect/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── features/
│       │   ├── auth/        # Login, Signup, ProtectedRoute
│       │   ├── dashboard/   # Financial dashboard (KPIs, charts)
│       │   ├── invoicing/   # Invoice list + Generate modal
│       │   ├── residents/   # Resident CRUD
│       │   ├── payments/    # Payment recording + auto-reconciliation
│       │   └── resident-portal/  # Resident-facing PWA interface
│       ├── components/
│       │   ├── ui/          # Button, Card, Badge, Table, Modal, Form
│       │   └── layout/      # AppShell, Sidebar, Topbar, MobileNav
│       ├── lib/             # supabase.js, queryClient.js, formatters.js
│       └── store/           # authStore.js (Zustand)
└── supabase/
    ├── 001_initial.sql      # Full schema + RLS + trigger + RPC functions
    └── 002_seed.sql         # Sample HOA, residents, invoices, payments
```

---

## Key Features (Phase 1)

| Feature | Status |
|---|---|
| Admin login/signup (Supabase Auth) | ✅ |
| Resident login/signup | ✅ |
| Financial dashboard (KPIs + charts) | ✅ |
| Invoice generation (bulk, idempotent) | ✅ |
| Auto-reconciliation (PostgreSQL trigger) | ✅ |
| Payment recording | ✅ |
| Resident management (per-unit dues) | ✅ |
| Resident portal (mobile-first) | ✅ |
| Realtime dashboard updates | ✅ |
| SMS/Email notifications | 🔸 Stub (console.log) |
| PayMongo/Xendit payment gateway | 🔸 Stub (payment_url field ready) |
| Multi-tenancy (multiple HOAs) | 🔸 Phase 2 |

---

## Future Integration Points

### Payment Gateway (Phase 2)
- `invoices.payment_url` — stores payment link URL
- `invoices.external_ref` — stores gateway reference
- Wire up `PayNowButton.jsx` → PayMongo/Xendit checkout

### SMS Notifications (Phase 2)
- `residents.phone` — stored per resident
- `useSendNotification()` hook → swap console.log for Semaphore/Twilio API call
- Supabase Edge Function `send-notification` ready to deploy

### Multi-tenancy (Phase 2)
- `hoa_id` already on all tables
- RLS policies already scoped to `hoa_id`
- Just need HOA registration flow + tenant routing

### Developers
- Allain Ralph Legaspi
- France Laurence Velarde
