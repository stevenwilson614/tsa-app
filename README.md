# TSA Sales — Lapor Penjualan Tahu

Mobile-first PWA for **Tahu Susu Antapani (TSA)**: workers report daily tahu sales per outlet,
the owner (Afyran) tracks live progress, runs team competitions (lomba), and shares learning
material. Built with React 19 + TypeScript + Vite + Tailwind, backed by Supabase, deployed to
GitHub Pages under `/tsa-app/`.

## Roles

- **Pekerja (worker)** — logs in with an outlet PIN or a personal 4-digit code.
  - `Lapor` — submit sales (terjual / sisa / tester / sisa kemarin) with automatic papan conversion.
  - `Live` — real-time outlet standings + owner announcements.
  - `Tim` — team & lomba standings (only shown when the owner enables **Mode Tim**).
  - `Belajar` — required/optional documents & videos with completion tracking.
- **Pemilik (owner)** — logs in with a PIN.
  - `Dashboard`, `Laporan` (charts, CSV export, filter by **outlet or worker**, edit/delete reports),
    `Tim & Lomba` (Mode Tim toggle + create/run competitions), `Materi (LMS)`,
    `Pengumuman`, `Pengaturan` (manage outlets; create workers; view a worker's access code and
    move them between outlets).

## Local development

```bash
npm install
cp .env.example .env.local   # fill in VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY
npm run dev                  # http://localhost:5173  (host:true exposes on LAN for phone testing)
```

`npm run build` type-checks and bundles to `dist/`. Pushing to `main` triggers
`.github/workflows/deploy.yml`, which builds and publishes to GitHub Pages.

## Supabase setup

Run the SQL files in the Supabase SQL editor **in order**:

1. `supabase/migrations/0001_init.sql` — tables, RLS, storage bucket, realtime.
2. `supabase/migrations/0002_worker_codes_tim_mode.sql` — worker access codes
   (`profiles.access_code`), `admin_update_worker` (move a worker between outlets),
   `app_settings.tim_mode`, the `competitions` (lomba) table, and owner edit/delete
   policies on `reports`. **Required for the worker-management, lomba, and Mode Tim features.**

Seed demo data (owner + one account per outlet) with `node scripts/seed.mjs`
(needs `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`).

> The anon key is safe to ship in the client bundle — every table is gated by Row Level Security.
> The `service_role` key is only used locally by the seed script and must never be committed.
