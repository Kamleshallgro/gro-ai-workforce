-- RLS / constraint behaviour tests. Run after migrations on the stub database.
\set ON_ERROR_STOP on
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'founder@example.com', '{"full_name":"Founder"}'),
  ('00000000-0000-0000-0000-0000000000a2', 'admin@example.com',   '{}'),
  ('00000000-0000-0000-0000-0000000000a3', 'viewer@example.com',  '{}');

do $$ begin
  assert (select count(*) from public.profiles) = 3, 'profile trigger should create 3 profiles';
  assert (select count(*) from public.profiles where role = 'viewer') = 3, 'new users default to viewer';
end $$;

-- Bootstrap (service/SQL editor context: auth.uid() is null)
update public.profiles set role = 'super_admin' where email = 'founder@example.com';
update public.profiles set role = 'admin' where email = 'admin@example.com';

create or replace function pg_temp.as_user(uid text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', uid, true);
  execute 'set local role authenticated';
end $$;

-- ---------- viewer ----------
\o /dev/null
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
\o
do $$ begin
  assert (select count(*) from public.agents) = 12, 'viewer can read 12 agents';
  assert (select count(*) from public.agents where operational_status = 'disabled' and not runtime_implemented and founder_approved_at is null) = 12, 'all 12 agents seeded disabled, no runtime, no approval';
  assert (select string_agg(id, ',' order by id) from public.agents where phase_status = 'eligible') = 'GRO-01,GRO-02,GRO-03,GRO-12', 'exactly the four Phase 01 agents are eligible';
  assert (select count(*) from public.profiles) = 1, 'viewer sees only own profile';
  assert (select count(*) from public.integration_settings) = 0, 'viewer cannot read integrations';
  assert (select count(*) from public.operational_budgets) = 0, 'viewer cannot read budgets';
end $$;
do $$ begin
  begin
    insert into public.leads (lead_type, organization_name, data_basis) values ('clinic', 'X', 'public_business_listing');
    assert false, 'viewer insert into leads must fail';
  exception when insufficient_privilege then null; end;
  begin
    update public.profiles set role = 'super_admin' where id = auth.uid();
    assert false, 'viewer self-promotion must fail';
  exception when insufficient_privilege then null; end;
end $$;
update public.profiles set full_name = 'Viewer Name' where id = auth.uid();
reset role;

-- ---------- admin ----------
\o /dev/null
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2');
\o
insert into public.leads (lead_type, organization_name, city, data_basis)
  values ('clinic', 'Test Ayurveda Clinic', 'Pune', 'public_business_listing');
do $$ begin
  assert (select count(*) from public.profiles) = 3, 'admin sees all profiles';
  assert (select count(*) from public.integration_settings) = 4, 'admin can read integrations';
  begin
    update public.system_settings set value = '{"requested":true}' where key = 'emergency_pause';
    assert not found, 'admin must not update emergency_pause';
  end;
  update public.system_settings set value = value || '{"daily_research_limit":0}' where key = 'research_preferences';
  assert found, 'admin can update research preferences';
  update public.agents set operational_status = 'disabled' where id = 'GRO-01';
  assert not found, 'admin cannot update agents';
  delete from public.leads;
  assert not found, 'admin cannot delete leads';
end $$;
insert into public.activity_logs (actor_type, actor_user_id, action) values ('user', auth.uid(), 'test.action');
do $$ begin
  begin
    insert into public.activity_logs (actor_type, actor_user_id, action) values ('system', null, 'spoof');
    assert false, 'spoofed log insert must fail';
  exception when insufficient_privilege then null; end;
  begin
    update public.activity_logs set action = 'tampered';
    assert false, 'activity log update must fail';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- ---------- super admin ----------
\o /dev/null
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
\o
update public.system_settings set value = value || '{"requested":true}' where key = 'emergency_pause';
do $$ begin
  begin
    update public.agents set operational_status = 'enabled' where id = 'GRO-01';
    assert false, 'enabling an agent without runtime must fail';
  exception when check_violation then null; end;
  begin
    update public.agents set runtime_implemented = true where id = 'GRO-01';
    assert false, 'client cannot set runtime_implemented';
  exception when insufficient_privilege then null; end;
  begin
    update public.agents set operational_status = 'paused' where id = 'GRO-05';
    assert false, 'locked agent must stay disabled';
  exception when check_violation then null; end;
  begin
    update public.profiles set role = 'viewer' where id = auth.uid();
    assert false, 'super admin cannot self-demote';
  exception when insufficient_privilege then null; end;
  begin
    update public.system_settings set value = value || '{"enforced_by_runtime":true}' where key = 'emergency_pause';
    assert false, 'client cannot claim emergency pause enforcement';
  exception when insufficient_privilege then null; end;
  begin
    update public.integration_settings set is_enabled = true where provider = 'whatsapp_business';
    assert false, 'communication integrations cannot be enabled in 07A';
  exception when check_violation then null; end;
end $$;
update public.profiles set role = 'admin' where email = 'viewer@example.com';
insert into public.operational_budgets (scope, period, limit_amount) values ('global', 'monthly', 0);
delete from public.leads where organization_name = 'Test Ayurveda Clinic';
reset role;

-- ---------- anonymous ----------
set local role anon;
do $$ begin
  begin
    perform count(*) from public.leads;
    assert false, 'anon must not read leads';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

rollback;
\echo 'RLS TESTS PASSED'
