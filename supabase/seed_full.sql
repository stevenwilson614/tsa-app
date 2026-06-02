-- ============================================================================
--  TSA Sales — ONE-PASTE bootstrap for a fresh Supabase project
--  Paste this ENTIRE file into: Supabase Dashboard → SQL Editor → New query → Run.
--  Self-contained & idempotent. Creates: schema + RLS + storage + realtime,
--  the 5 name+PIN accounts (PIN = password, inserted directly so NO service_role
--  key / Node seed is required), and demo data incl. the exact IMG_4903 numbers.
--
--  Logins after running:
--    Owner   — owner@tsa.local        PIN 1379   (display: "Afyran (Pemilik)")
--    Worker  — jayamukti@tsa.local    PIN 1111
--    Worker  — karangasih@tsa.local   PIN 2222
--    Worker  — bsd@tsa.local          PIN 3333
--    Worker  — sukadami@tsa.local     PIN 4444
-- ============================================================================

create extension if not exists pgcrypto;

-- ───────────────────────── 1. SCHEMA (mirrors migrations/0001_init.sql) ─────────────────────────
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  color text not null default '#C8362A',
  created_at timestamptz not null default now()
);

create table if not exists public.outlets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  team_id uuid references public.teams(id) on delete set null,
  pcs_per_papan integer not null default 158,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  outlet_id uuid references public.outlets(id) on delete set null,
  role text not null default 'worker' check (role in ('worker','owner')),
  display_name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references public.outlets(id) on delete cascade,
  report_date date not null default (now() at time zone 'Asia/Jakarta')::date,
  tahu_terjual integer not null default 0,
  sisa_total_pcs integer not null default 0,
  sisa_papan numeric(6,1),
  tahu_tester integer not null default 0,
  sisa_kemarin integer not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists reports_outlet_date_idx
  on public.reports (outlet_id, report_date desc, created_at desc);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null default '',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.lms_items (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('doc','video')),
  title text not null,
  description text,
  storage_path text,
  external_url text,
  required boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.lms_completions (
  id uuid primary key default gen_random_uuid(),
  lms_item_id uuid not null references public.lms_items(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  progress numeric(5,2) not null default 0,
  completed_at timestamptz,
  unique (lms_item_id, user_id)
);

-- Helper functions (SECURITY DEFINER avoids RLS recursion)
create or replace function public.is_owner()
returns boolean language sql security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'owner');
$$;

create or replace function public.my_outlet_id()
returns uuid language sql security definer set search_path = public as $$
  select outlet_id from public.profiles where id = auth.uid();
$$;

-- RLS
alter table public.teams            enable row level security;
alter table public.outlets          enable row level security;
alter table public.profiles         enable row level security;
alter table public.reports          enable row level security;
alter table public.announcements    enable row level security;
alter table public.lms_items        enable row level security;
alter table public.lms_completions  enable row level security;

drop policy if exists teams_read on public.teams;
drop policy if exists teams_write on public.teams;
create policy teams_read  on public.teams for select to authenticated using (true);
create policy teams_write on public.teams for all to authenticated using (public.is_owner()) with check (public.is_owner());

drop policy if exists outlets_read on public.outlets;
drop policy if exists outlets_anon_read on public.outlets;
drop policy if exists outlets_write on public.outlets;
create policy outlets_read      on public.outlets for select to authenticated using (true);
-- Login screen (pre-auth) lists active outlets so a worker can pick theirs + enter a PIN.
create policy outlets_anon_read on public.outlets for select to anon using (active);
create policy outlets_write     on public.outlets for all to authenticated using (public.is_owner()) with check (public.is_owner());

drop policy if exists profiles_read on public.profiles;
drop policy if exists profiles_self_update on public.profiles;
drop policy if exists profiles_owner_all on public.profiles;
create policy profiles_read        on public.profiles for select to authenticated using (true);
create policy profiles_self_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_owner_all   on public.profiles for all to authenticated using (public.is_owner()) with check (public.is_owner());

drop policy if exists reports_read on public.reports;
drop policy if exists reports_insert on public.reports;
drop policy if exists reports_update on public.reports;
create policy reports_read   on public.reports for select to authenticated using (true);
create policy reports_insert on public.reports for insert to authenticated
  with check (public.is_owner() or outlet_id = public.my_outlet_id());
create policy reports_update on public.reports for update to authenticated
  using (public.is_owner() or created_by = auth.uid())
  with check (public.is_owner() or created_by = auth.uid());

drop policy if exists ann_read on public.announcements;
drop policy if exists ann_write on public.announcements;
create policy ann_read  on public.announcements for select to authenticated using (true);
create policy ann_write on public.announcements for all to authenticated using (public.is_owner()) with check (public.is_owner());

drop policy if exists lms_read on public.lms_items;
drop policy if exists lms_write on public.lms_items;
create policy lms_read  on public.lms_items for select to authenticated using (true);
create policy lms_write on public.lms_items for all to authenticated using (public.is_owner()) with check (public.is_owner());

drop policy if exists lmsc_read on public.lms_completions;
drop policy if exists lmsc_insert on public.lms_completions;
drop policy if exists lmsc_update on public.lms_completions;
create policy lmsc_read   on public.lms_completions for select to authenticated using (user_id = auth.uid() or public.is_owner());
create policy lmsc_insert on public.lms_completions for insert to authenticated with check (user_id = auth.uid());
create policy lmsc_update on public.lms_completions for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Storage (LMS files)
insert into storage.buckets (id, name, public)
values ('lms', 'lms', true)
on conflict (id) do nothing;

drop policy if exists "lms public read" on storage.objects;
drop policy if exists "lms owner write" on storage.objects;
drop policy if exists "lms owner delete" on storage.objects;
create policy "lms public read"  on storage.objects for select using (bucket_id = 'lms');
create policy "lms owner write"  on storage.objects for insert to authenticated with check (bucket_id = 'lms' and public.is_owner());
create policy "lms owner delete" on storage.objects for delete to authenticated using (bucket_id = 'lms' and public.is_owner());

-- Realtime
do $$
begin
  alter publication supabase_realtime add table public.reports;
  alter publication supabase_realtime add table public.announcements;
  alter publication supabase_realtime add table public.lms_completions;
  alter publication supabase_realtime add table public.lms_items;
  alter publication supabase_realtime add table public.outlets;
exception when duplicate_object then null;
end $$;

-- ───────────────────────── 2. AUTH USERS (owner + 4 workers; PIN = password) ─────────────────────────
-- Inserted directly into GoTrue tables with fixed UUIDs. Empty-string tokens avoid
-- the known GoTrue "NULL token" sign-in error. email_confirmed_at => instantly usable.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values
  ('00000000-0000-0000-0000-000000000000','11111111-1111-4111-8111-111111111111','authenticated','authenticated','owner@tsa.local',      crypt('1379', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}','{"display_name":"Afyran (Pemilik)"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000','22222222-2222-4222-8222-222222222222','authenticated','authenticated','jayamukti@tsa.local',  crypt('1111', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}','{"display_name":"TSA Jayamukti"}',    now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000','33333333-3333-4333-8333-333333333333','authenticated','authenticated','karangasih@tsa.local', crypt('2222', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}','{"display_name":"TSA Karangasih"}',   now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000','44444444-4444-4444-8444-444444444444','authenticated','authenticated','bsd@tsa.local',        crypt('3333', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}','{"display_name":"TSA BSD"}',          now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000','55555555-5555-4555-8555-555555555555','authenticated','authenticated','sukadami@tsa.local',   crypt('4444', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}','{"display_name":"TSA Sukadami"}',     now(), now(), '', '', '', '')
on conflict do nothing;

insert into auth.identities (
  id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
) values
  (gen_random_uuid(),'11111111-1111-4111-8111-111111111111','11111111-1111-4111-8111-111111111111','{"sub":"11111111-1111-4111-8111-111111111111","email":"owner@tsa.local","email_verified":true,"phone_verified":false}','email', now(), now(), now()),
  (gen_random_uuid(),'22222222-2222-4222-8222-222222222222','22222222-2222-4222-8222-222222222222','{"sub":"22222222-2222-4222-8222-222222222222","email":"jayamukti@tsa.local","email_verified":true,"phone_verified":false}','email', now(), now(), now()),
  (gen_random_uuid(),'33333333-3333-4333-8333-333333333333','33333333-3333-4333-8333-333333333333','{"sub":"33333333-3333-4333-8333-333333333333","email":"karangasih@tsa.local","email_verified":true,"phone_verified":false}','email', now(), now(), now()),
  (gen_random_uuid(),'44444444-4444-4444-8444-444444444444','44444444-4444-4444-8444-444444444444','{"sub":"44444444-4444-4444-8444-444444444444","email":"bsd@tsa.local","email_verified":true,"phone_verified":false}','email', now(), now(), now()),
  (gen_random_uuid(),'55555555-5555-4555-8555-555555555555','55555555-5555-4555-8555-555555555555','{"sub":"55555555-5555-4555-8555-555555555555","email":"sukadami@tsa.local","email_verified":true,"phone_verified":false}','email', now(), now(), now())
on conflict do nothing;

-- ───────────────────────── 3. DEMO DATA ─────────────────────────
insert into public.teams (id, name, color) values
  ('a1111111-1111-4111-8111-111111111111','Tim Merah','#C8362A'),
  ('a2222222-2222-4222-8222-222222222222','Tim Biru','#2D6CDF')
on conflict (name) do nothing;

insert into public.outlets (id, name, slug, team_id, pcs_per_papan, active) values
  ('c1111111-1111-4111-8111-111111111111','TSA Jayamukti', 'jayamukti', 'a1111111-1111-4111-8111-111111111111',158,true),
  ('c2222222-2222-4222-8222-222222222222','TSA Karangasih','karangasih','a1111111-1111-4111-8111-111111111111',158,true),
  ('c3333333-3333-4333-8333-333333333333','TSA BSD',       'bsd',       'a2222222-2222-4222-8222-222222222222',158,true),
  ('c4444444-4444-4444-8444-444444444444','TSA Sukadami',  'sukadami',  'a2222222-2222-4222-8222-222222222222',158,true)
on conflict (slug) do nothing;

insert into public.profiles (id, outlet_id, role, display_name) values
  ('11111111-1111-4111-8111-111111111111', null,                                   'owner',  'Afyran (Pemilik)'),
  ('22222222-2222-4222-8222-222222222222','c1111111-1111-4111-8111-111111111111', 'worker', 'TSA Jayamukti'),
  ('33333333-3333-4333-8333-333333333333','c2222222-2222-4222-8222-222222222222', 'worker', 'TSA Karangasih'),
  ('44444444-4444-4444-8444-444444444444','c3333333-3333-4333-8333-333333333333', 'worker', 'TSA BSD'),
  ('55555555-5555-4555-8555-555555555555','c4444444-4444-4444-8444-444444444444', 'worker', 'TSA Sukadami')
on conflict (id) do nothing;

-- Reports: 3 days of running totals. 2026-06-01 = exact IMG_4903 numbers.
delete from public.reports where report_date in ('2026-05-30','2026-05-31','2026-06-01');
insert into public.reports
  (outlet_id, report_date, tahu_terjual, sisa_total_pcs, sisa_papan, tahu_tester, sisa_kemarin, created_by) values
  -- 2026-05-30
  ('c1111111-1111-4111-8111-111111111111','2026-05-30',220, 760,4.8,0,  0,'22222222-2222-4222-8222-222222222222'),
  ('c2222222-2222-4222-8222-222222222222','2026-05-30',250, 690,4.4,1,  0,'33333333-3333-4333-8333-333333333333'),
  ('c3333333-3333-4333-8333-333333333333','2026-05-30',405, 980,6.2,2,  0,'44444444-4444-4444-8444-444444444444'),
  ('c4444444-4444-4444-8444-444444444444','2026-05-30',230, 410,2.6,0,  0,'55555555-5555-4555-8555-555555555555'),
  -- 2026-05-31
  ('c1111111-1111-4111-8111-111111111111','2026-05-31',198, 980,6.2,1, 50,'22222222-2222-4222-8222-222222222222'),
  ('c2222222-2222-4222-8222-222222222222','2026-05-31',271, 540,3.4,0,120,'33333333-3333-4333-8333-333333333333'),
  ('c3333333-3333-4333-8333-333333333333','2026-05-31',388,1100,7.0,3,  0,'44444444-4444-4444-8444-444444444444'),
  ('c4444444-4444-4444-8444-444444444444','2026-05-31',205, 300,1.9,0, 40,'55555555-5555-4555-8555-555555555555'),
  -- 2026-06-01  (IMG_4903)
  ('c1111111-1111-4111-8111-111111111111','2026-06-01',242,1230,7.8,0,  0,'22222222-2222-4222-8222-222222222222'),
  ('c2222222-2222-4222-8222-222222222222','2026-06-01',233, 746,4.7,0,278,'33333333-3333-4333-8333-333333333333'),
  ('c3333333-3333-4333-8333-333333333333','2026-06-01',430,1440,9.2,2,  0,'44444444-4444-4444-8444-444444444444'),
  ('c4444444-4444-4444-8444-444444444444','2026-06-01',246,   0,null,0, 0,'55555555-5555-4555-8555-555555555555');

insert into public.announcements (title, body, created_by)
select 'Selamat datang di TSA Sales!',
       'Mulai hari ini semua laporan penjualan lewat aplikasi ya. Lapor tiap 4 jam seperti biasa. Semangat tim!',
       '11111111-1111-4111-8111-111111111111'
where not exists (select 1 from public.announcements where title = 'Selamat datang di TSA Sales!');

insert into public.lms_items (type, title, description, external_url, required)
select 'video',
       'Cara Menawarkan Tahu ke Pelanggan Baru',
       'Video singkat teknik penawaran agar penjualan naik. Tonton sampai selesai.',
       'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
       true
where not exists (select 1 from public.lms_items where title = 'Cara Menawarkan Tahu ke Pelanggan Baru');
