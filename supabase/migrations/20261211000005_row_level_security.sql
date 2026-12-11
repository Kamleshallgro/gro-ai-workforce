-- GRO AI WORKFORCE — Module 07A
-- Migration 0005: Row Level Security
-- Model: deny by default. Anonymous users have no access. Authenticated users
-- need an ACTIVE profile. viewer = read, admin = operate, super_admin = control.

-- Defence in depth: the anon role gets nothing on application tables.
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke execute on all functions in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;

-- activity_logs is append-only for clients.
revoke update, delete, truncate on public.activity_logs from authenticated;

do $$
declare t text;
begin
  foreach t in array array[
    'roles', 'profiles', 'agents', 'agent_configurations', 'research_campaigns',
    'lead_sources', 'leads', 'lead_verifications', 'lead_qualifications', 'tasks',
    'activity_logs', 'company_knowledge', 'integration_settings', 'system_settings',
    'operational_budgets'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- roles -----------------------------------------------------------------------
create policy roles_select on public.roles
  for select to authenticated using (public.has_app_access());

-- profiles ----------------------------------------------------------------------
create policy profiles_select_self_or_admin on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy profiles_update_super_admin on public.profiles
  for update to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- agents ------------------------------------------------------------------------
create policy agents_select on public.agents
  for select to authenticated using (public.has_app_access());

create policy agents_update_super_admin on public.agents
  for update to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- agent_configurations ----------------------------------------------------------
create policy agent_configurations_select on public.agent_configurations
  for select to authenticated using (public.has_app_access());
create policy agent_configurations_insert on public.agent_configurations
  for insert to authenticated with check (public.is_admin());
create policy agent_configurations_update on public.agent_configurations
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Operational data: read = any active user, write = admin, delete = super admin.
do $$
declare t text;
begin
  foreach t in array array[
    'research_campaigns', 'lead_sources', 'leads', 'lead_verifications',
    'lead_qualifications', 'tasks', 'company_knowledge'
  ] loop
    execute format('create policy %I on public.%I for select to authenticated using (public.has_app_access())', t || '_select', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.is_admin())', t || '_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.is_admin()) with check (public.is_admin())', t || '_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using (public.is_super_admin())', t || '_delete', t);
  end loop;
end $$;

-- activity_logs -----------------------------------------------------------------
create policy activity_logs_select on public.activity_logs
  for select to authenticated using (public.has_app_access());

create policy activity_logs_insert_own on public.activity_logs
  for insert to authenticated
  with check (
    public.has_app_access()
    and actor_type = 'user'
    and actor_user_id = auth.uid()
    and actor_agent_id is null
  );

-- integration_settings ----------------------------------------------------------
create policy integration_settings_select on public.integration_settings
  for select to authenticated using (public.is_admin());
create policy integration_settings_update on public.integration_settings
  for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

-- system_settings ---------------------------------------------------------------
create policy system_settings_select on public.system_settings
  for select to authenticated using (public.has_app_access());

-- Admins may edit research preferences; everything else is super admin only.
create policy system_settings_update_admin on public.system_settings
  for update to authenticated
  using (public.is_admin() and key = 'research_preferences')
  with check (public.is_admin() and key = 'research_preferences');

create policy system_settings_update_super_admin on public.system_settings
  for update to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- operational_budgets -----------------------------------------------------------
create policy operational_budgets_select on public.operational_budgets
  for select to authenticated using (public.is_admin());
create policy operational_budgets_insert on public.operational_budgets
  for insert to authenticated with check (public.is_super_admin());
create policy operational_budgets_update on public.operational_budgets
  for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
create policy operational_budgets_delete on public.operational_budgets
  for delete to authenticated using (public.is_super_admin());
