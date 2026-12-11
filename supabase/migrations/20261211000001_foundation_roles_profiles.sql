-- GRO AI WORKFORCE — Module 07A
-- Migration 0001: extensions, shared helpers, roles, profiles
-- Data policy: professional/business information only. No patient records or private personal data.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Shared trigger: maintain updated_at
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- roles (reference data)
-- ---------------------------------------------------------------------------
create table public.roles (
  id          text primary key check (id in ('super_admin', 'admin', 'viewer')),
  name        text not null,
  description text not null,
  rank        smallint not null unique check (rank between 1 and 100),
  created_at  timestamptz not null default now()
);

insert into public.roles (id, name, description, rank) values
  ('super_admin', 'Super Admin', 'Founder-level control: users, roles, agents, integrations, budgets, emergency pause.', 100),
  ('admin',       'Admin',       'Operational management of leads, campaigns, tasks and knowledge base.',            50),
  ('viewer',      'Viewer',      'Read-only access to dashboards and records.',                                       10);

-- ---------------------------------------------------------------------------
-- profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text check (full_name is null or char_length(full_name) <= 120),
  role        text not null default 'viewer' references public.roles (id) on update cascade,
  is_active   boolean not null default true,
  timezone    text not null default 'Asia/Kolkata',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index profiles_role_idx on public.profiles (role);
create unique index profiles_email_lower_idx on public.profiles (lower(email));

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Authorization helpers (SECURITY DEFINER so RLS policies can call them
-- without recursive policy evaluation on profiles).
-- ---------------------------------------------------------------------------
create or replace function public.current_app_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select p.role
  from public.profiles p
  where p.id = auth.uid() and p.is_active = true
$$;

create or replace function public.has_app_access()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_app_role() in ('super_admin', 'admin', 'viewer'), false)
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_app_role() in ('super_admin', 'admin'), false)
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_app_role() = 'super_admin', false)
$$;

-- ---------------------------------------------------------------------------
-- New auth user -> profile (always 'viewer'; promotion is a super-admin action)
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    nullif(left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- ---------------------------------------------------------------------------
-- Privilege-escalation guard: only a super admin may change role / is_active.
-- Direct SQL by the postgres/service role (auth.uid() is null) is permitted so
-- the founder can bootstrap the first super admin from the SQL editor.
-- ---------------------------------------------------------------------------
create or replace function public.guard_profile_privileges()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if (new.role is distinct from old.role or new.is_active is distinct from old.is_active)
     and not public.is_super_admin() then
    raise exception 'Only a super admin may change role or account status'
      using errcode = '42501';
  end if;

  if new.id is distinct from old.id or new.email is distinct from old.email then
    raise exception 'Profile id and email are managed by authentication'
      using errcode = '42501';
  end if;

  -- A super admin cannot demote or deactivate themselves (prevents lock-out).
  if old.id = auth.uid() and old.role = 'super_admin'
     and (new.role <> 'super_admin' or new.is_active = false) then
    raise exception 'Super admins cannot demote or deactivate their own account'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger profiles_guard_privileges
  before update on public.profiles
  for each row execute function public.guard_profile_privileges();
