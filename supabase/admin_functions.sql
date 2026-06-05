-- ───────────────────────────────────────────────────────────────────────────
-- admin_create_worker — let the owner add a named worker from the app.
--
-- Supabase has no native PIN signup and rejects <6-char passwords via signUp,
-- so we mint the auth user directly (same proven pattern as seed_full.sql):
--   • synthetic email  w{code}@tsa.local
--   • 4-digit code as the password (bcrypt), email pre-confirmed
--   • matching public.profiles row (role 'worker', linked to an outlet)
--
-- SECURITY DEFINER runs as the function owner (postgres) so it may touch the
-- auth schema. The owner check (public.is_owner) gates it to the owner account,
-- so the anon/worker clients cannot call it to forge accounts.
--
-- Run this ONCE in the Supabase SQL editor (Project fsuqrlmtwcweijrnoosx).
-- ───────────────────────────────────────────────────────────────────────────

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

  -- Pick an unused 4-digit code.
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
    json_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true, 'phone_verified', false),
    'email', now(), now(), now()
  );

  insert into public.profiles (id, outlet_id, role, display_name)
  values (v_id, p_outlet_id, 'worker', p_name);

  return v_code;
end;
$$;

revoke all     on function public.admin_create_worker(text, uuid) from public, anon;
grant  execute on function public.admin_create_worker(text, uuid) to authenticated;
