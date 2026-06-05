-- ─────────────────────────────────────────────────────────────────────────────
-- Migration 0002 — worker access codes, tim mode, competitions, report editing
--
-- Paste this in the Supabase SQL editor for project fsuqrlmtwcweijrnoosx.
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Store the auto-generated code in profiles so the owner can look it up
alter table public.profiles add column if not exists access_code text;

-- Backfill existing code-based workers: their email is w{code}@tsa.local
update public.profiles p
set access_code = substring(u.email, 2, 4)
from auth.users u
where p.id = u.id
  and p.role = 'worker'
  and u.email ~ '^w[0-9]{4}@tsa\.local$';

-- 2. App-wide settings (key/value store — first use: tim_mode)
create table if not exists public.app_settings (
  key        text primary key,
  value      jsonb not null default 'false'::jsonb,
  updated_at timestamptz default now()
);
alter table public.app_settings enable row level security;

create policy "owner manages settings" on public.app_settings
  for all using (public.is_owner()) with check (public.is_owner());
create policy "authenticated reads settings" on public.app_settings
  for select using (auth.role() = 'authenticated');

insert into public.app_settings (key, value)
  values ('tim_mode', 'false') on conflict do nothing;

-- 3. Competitions / lomba
create table if not exists public.competitions (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  start_date  date not null,
  end_date    date not null,
  active      boolean not null default true,
  created_by  uuid references auth.users(id),
  created_at  timestamptz default now()
);
alter table public.competitions enable row level security;

create policy "owner manages competitions" on public.competitions
  for all using (public.is_owner()) with check (public.is_owner());
create policy "authenticated reads competitions" on public.competitions
  for select using (auth.role() = 'authenticated');

-- 4. Let owner edit and delete reports
do $$ begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'reports' and policyname = 'owner update reports'
  ) then
    create policy "owner update reports" on public.reports
      for update using (public.is_owner()) with check (public.is_owner());
  end if;
  if not exists (
    select 1 from pg_policies
    where tablename = 'reports' and policyname = 'owner delete reports'
  ) then
    create policy "owner delete reports" on public.reports
      for delete using (public.is_owner());
  end if;
end $$;

-- 5. Updated admin_create_worker — now also stores code in profiles.access_code
create extension if not exists pgcrypto;

create or replace function public.admin_create_worker(p_name text, p_outlet_id uuid)
returns text
language plpgsql
security definer
set search_path = public, auth, extensions
as $$
declare
  v_id    uuid;
  v_code  text;
  v_email text;
  v_try   int := 0;
begin
  if not public.is_owner() then
    raise exception 'Hanya pemilik yang dapat menambah pekerja.';
  end if;
  if coalesce(btrim(p_name), '') = '' then
    raise exception 'Nama pekerja wajib diisi.';
  end if;
  if not exists (select 1 from public.outlets where id = p_outlet_id) then
    raise exception 'Outlet tidak ditemukan.';
  end if;

  loop
    v_try  := v_try + 1;
    v_code := lpad((floor(random() * 10000))::int::text, 4, '0');
    v_email := 'w' || v_code || '@tsa.local';
    exit when not exists (select 1 from auth.users where email = v_email);
    if v_try > 80 then
      raise exception 'Gagal membuat kode unik, coba lagi.';
    end if;
  end loop;

  v_id := gen_random_uuid();

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
    v_email, crypt(v_code, gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}',
    json_build_object('display_name', p_name),
    now(), now(), '', '', '', ''
  );

  insert into auth.identities (
    id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  ) values (
    gen_random_uuid(), v_id, v_id::text,
    json_build_object('sub', v_id::text, 'email', v_email,
                      'email_verified', true, 'phone_verified', false),
    'email', now(), now(), now()
  );

  insert into public.profiles (id, outlet_id, role, display_name, access_code)
  values (v_id, p_outlet_id, 'worker', p_name, v_code);

  return v_code;
end;
$$;

revoke all     on function public.admin_create_worker(text, uuid) from public, anon;
grant  execute on function public.admin_create_worker(text, uuid) to authenticated;

-- 6. admin_update_worker — move a worker to a different outlet
create or replace function public.admin_update_worker(p_worker_id uuid, p_outlet_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth, extensions
as $$
begin
  if not public.is_owner() then
    raise exception 'Hanya pemilik yang dapat mengubah data pekerja.';
  end if;
  if not exists (select 1 from public.outlets where id = p_outlet_id) then
    raise exception 'Outlet tidak ditemukan.';
  end if;
  update public.profiles
  set outlet_id = p_outlet_id
  where id = p_worker_id and role = 'worker';
end;
$$;

revoke all     on function public.admin_update_worker(uuid, uuid) from public, anon;
grant  execute on function public.admin_update_worker(uuid, uuid) to authenticated;

-- 7. Realtime — push competition + settings changes to connected clients
do $$
begin
  alter publication supabase_realtime add table public.competitions;
  alter publication supabase_realtime add table public.app_settings;
exception when duplicate_object then null;
end $$;
