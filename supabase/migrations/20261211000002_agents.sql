-- GRO AI WORKFORCE — Module 07A
-- Migration 0002: AI workforce registry and configurations

create table public.agents (
  id                    text primary key check (id ~ '^GRO-[0-9]{2}$'),
  name                  text not null,
  title                 text not null unique,
  department            text not null,
  description           text not null,
  activation_phase      smallint not null check (activation_phase between 1 and 9),
  phase_status          text not null default 'locked'
                          check (phase_status in ('eligible', 'locked')),
  configuration_status  text not null default 'not_configured'
                          check (configuration_status in ('not_configured', 'configured', 'tested', 'approved')),
  operational_status    text not null default 'disabled'
                          check (operational_status in ('disabled', 'enabled', 'paused')),
  runtime_implemented   boolean not null default false,
  founder_approved_at   timestamptz,
  founder_approved_by   uuid references public.profiles (id) on delete set null,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),

  -- An agent may only be enabled when its runtime exists, it is in an eligible
  -- phase, it has been tested/approved, and the founder has approved it.
  constraint agents_enable_requires_readiness check (
    operational_status <> 'enabled'
    or (
      runtime_implemented
      and phase_status = 'eligible'
      and configuration_status = 'approved'
      and founder_approved_at is not null
    )
  ),
  -- Locked (future-phase) agents can never leave the disabled state.
  constraint agents_locked_stay_disabled check (
    phase_status = 'eligible' or operational_status = 'disabled'
  )
);

create index agents_phase_idx on public.agents (activation_phase);

create trigger agents_set_updated_at
  before update on public.agents
  for each row execute function public.set_updated_at();

-- Identity fields and the runtime flag cannot be changed from the client.
-- runtime_implemented is set only by a deployment/service-role process after
-- the worker runtime for that agent exists and has passed testing.
create or replace function public.guard_agent_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;
  if new.id is distinct from old.id
     or new.title is distinct from old.title
     or new.activation_phase is distinct from old.activation_phase
     or new.phase_status is distinct from old.phase_status
     or new.runtime_implemented is distinct from old.runtime_implemented then
    raise exception 'Agent identity, phase and runtime flags are managed by deployment, not the client'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger agents_guard_changes
  before update on public.agents
  for each row execute function public.guard_agent_changes();

-- Permanent identities. All start disabled; only Phase 01 agents are eligible.
insert into public.agents (id, name, title, department, description, activation_phase, phase_status) values
  ('GRO-01', 'GRO-01', 'Lead Research Executive',          'Research',           'Researches publicly listed professional and business leads (doctors, clinics, distributors).', 1, 'eligible'),
  ('GRO-02', 'GRO-02', 'Data Verification Executive',      'Research',           'Verifies lead records against permitted public business sources.',                         1, 'eligible'),
  ('GRO-03', 'GRO-03', 'Lead Qualification Executive',     'Sales Operations',   'Scores and qualifies verified leads against GRO AYURVEDA criteria.',                         1, 'eligible'),
  ('GRO-04', 'GRO-04', 'Client Outreach Executive',        'Sales',              'Prepares outreach to qualified leads (future phase; no external communication in 07A).',     2, 'locked'),
  ('GRO-05', 'GRO-05', 'AI Sales Executive',               'Sales',              'Supports sales conversations and product information requests.',                            2, 'locked'),
  ('GRO-06', 'GRO-06', 'Doctor Relationship Manager',      'Partnerships',       'Manages ongoing professional relationships with Ayurvedic doctors.',                        3, 'locked'),
  ('GRO-07', 'GRO-07', 'Distributor Development Manager',  'Partnerships',       'Develops and supports the distributor network.',                                            3, 'locked'),
  ('GRO-08', 'GRO-08', 'Follow-up Executive',              'Sales',              'Schedules and tracks follow-ups on open opportunities.',                                     2, 'locked'),
  ('GRO-09', 'GRO-09', 'Sales Conversion Manager',         'Sales',              'Oversees pipeline conversion and deal progression.',                                         3, 'locked'),
  ('GRO-10', 'GRO-10', 'Customer Retention Manager',       'Customer Success',   'Supports retention and repeat business with existing partners.',                            4, 'locked'),
  ('GRO-11', 'GRO-11', 'Digital Marketing Manager',        'Marketing',          'Plans digital marketing initiatives.',                                                       4, 'locked'),
  ('GRO-12', 'GRO-12', 'AI Business Manager',              'Management',         'Coordinates the AI workforce, reporting and operational oversight.',                         1, 'eligible');

create table public.agent_configurations (
  id          uuid primary key default gen_random_uuid(),
  agent_id    text not null references public.agents (id) on delete cascade,
  version     integer not null check (version >= 1),
  config      jsonb not null default '{}'::jsonb check (jsonb_typeof(config) = 'object'),
  is_active   boolean not null default false,
  notes       text,
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (agent_id, version)
);

-- At most one active configuration per agent.
create unique index agent_configurations_one_active_idx
  on public.agent_configurations (agent_id) where is_active;

create trigger agent_configurations_set_updated_at
  before update on public.agent_configurations
  for each row execute function public.set_updated_at();
