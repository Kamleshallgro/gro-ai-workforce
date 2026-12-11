-- GRO AI WORKFORCE — Module 07A
-- Migration 0006: security hardening from the Module 07A final audit.

-- 1. Pin search_path on the remaining function (Supabase linter: function_search_path_mutable).
alter function public.set_updated_at() set search_path = public;

-- 2. Only the worker runtime (service role / SQL context, auth.uid() is null) may
--    report that the emergency pause is enforced. Clients, including super admins,
--    cannot set enforced_by_runtime, so the UI can never show a fabricated
--    "enforced" status.
create or replace function public.guard_system_settings()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;
  if new.key is distinct from old.key then
    raise exception 'Setting keys cannot be renamed' using errcode = '42501';
  end if;
  if new.key = 'emergency_pause'
     and (new.value -> 'enforced_by_runtime') is distinct from (old.value -> 'enforced_by_runtime') then
    raise exception 'Emergency pause enforcement status is reported by the worker runtime only'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger system_settings_guard
  before update on public.system_settings
  for each row execute function public.guard_system_settings();
