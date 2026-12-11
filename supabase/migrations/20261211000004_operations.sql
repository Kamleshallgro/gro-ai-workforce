-- GRO AI WORKFORCE — Module 07A
-- Migration 0004: tasks, activity logs, knowledge base, integrations, settings, budgets

create table public.tasks (
  id                 uuid primary key default gen_random_uuid(),
  title              text not null check (char_length(title) between 3 and 200),
  description        text,
  task_type          text not null default 'manual'
                       check (task_type in ('manual', 'lead_research', 'lead_verification', 'lead_qualification', 'reporting', 'other')),
  status             text not null default 'queued'
                       check (status in ('queued', 'in_progress', 'blocked', 'completed', 'failed', 'cancelled')),
  priority           text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  assigned_agent_id  text references public.agents (id) on delete set null,
  assigned_user_id   uuid references public.profiles (id) on delete set null,
  campaign_id        uuid references public.research_campaigns (id) on delete set null,
  lead_id            uuid references public.leads (id) on delete set null,
  due_at             timestamptz,
  started_at         timestamptz,
  completed_at       timestamptz,
  error_message      text,
  created_by         uuid references public.profiles (id) on delete set null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index tasks_status_priority_idx on public.tasks (status, priority);
create index tasks_agent_idx on public.tasks (assigned_agent_id);
create index tasks_campaign_idx on public.tasks (campaign_id);
create index tasks_created_at_idx on public.tasks (created_at desc);

create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- Append-only audit trail.
create table public.activity_logs (
  id              bigint generated always as identity primary key,
  actor_type      text not null check (actor_type in ('user', 'agent', 'system')),
  actor_user_id   uuid references public.profiles (id) on delete set null,
  actor_agent_id  text references public.agents (id) on delete set null,
  action          text not null check (char_length(action) between 2 and 120),
  entity_type     text,
  entity_id       text,
  metadata        jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at      timestamptz not null default now()
);

create index activity_logs_created_at_idx on public.activity_logs (created_at desc);
create index activity_logs_entity_idx on public.activity_logs (entity_type, entity_id);

create table public.company_knowledge (
  id                uuid primary key default gen_random_uuid(),
  title             text not null check (char_length(title) between 3 and 200),
  category          text not null default 'general'
                      check (category in ('general', 'products', 'brand', 'policies', 'sales', 'compliance', 'faq')),
  content           text not null,
  source_reference  text,
  status            text not null default 'draft' check (status in ('draft', 'approved', 'archived')),
  version           integer not null default 1 check (version >= 1),
  approved_by       uuid references public.profiles (id) on delete set null,
  approved_at       timestamptz,
  created_by        uuid references public.profiles (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint company_knowledge_approved check (status <> 'approved' or approved_at is not null)
);

create index company_knowledge_category_idx on public.company_knowledge (category, status);

create trigger company_knowledge_set_updated_at
  before update on public.company_knowledge
  for each row execute function public.set_updated_at();

-- Integration registry. Holds NON-SECRET configuration only. Secrets live in
-- server environment variables / Supabase Vault; secret_ref stores the name.
create table public.integration_settings (
  id               uuid primary key default gen_random_uuid(),
  provider         text not null unique check (provider ~ '^[a-z0-9_]{2,40}$'),
  display_name     text not null,
  category         text not null check (category in ('ai_model', 'data_source', 'communication', 'storage', 'analytics', 'other')),
  status           text not null default 'not_configured'
                     check (status in ('not_configured', 'configured', 'connected', 'error', 'disabled')),
  is_enabled       boolean not null default false,
  config           jsonb not null default '{}'::jsonb check (jsonb_typeof(config) = 'object'),
  secret_ref       text check (secret_ref is null or secret_ref ~ '^[A-Z0-9_]{2,80}$'),
  last_checked_at  timestamptz,
  notes            text,
  updated_by       uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  -- Communication channels cannot be enabled in Module 07A (no outbound messaging).
  constraint integration_settings_no_comm_in_07a check (category <> 'communication' or is_enabled = false)
);

create trigger integration_settings_set_updated_at
  before update on public.integration_settings
  for each row execute function public.set_updated_at();

insert into public.integration_settings (provider, display_name, category, notes) values
  ('ai_model_provider', 'AI Model Provider',          'ai_model',      'LLM provider for agent runtime. Planned for Module 07B+.'),
  ('places_directory',  'Business Places Directory',  'data_source',   'Public business listings source for lead research. Planned.'),
  ('whatsapp_business', 'WhatsApp Business',          'communication', 'Outbound messaging is out of scope for Module 07A and locked.'),
  ('email_delivery',    'Email Delivery',             'communication', 'Outbound email is out of scope for Module 07A and locked.');

-- Key/value system settings.
create table public.system_settings (
  key          text primary key check (key ~ '^[a-z0-9_]{2,60}$'),
  value        jsonb not null,
  description  text,
  updated_by   uuid references public.profiles (id) on delete set null,
  updated_at   timestamptz not null default now()
);

create trigger system_settings_set_updated_at
  before update on public.system_settings
  for each row execute function public.set_updated_at();

insert into public.system_settings (key, value, description) values
  ('company_profile', jsonb_build_object(
      'company_name', 'GRO AYURVEDA',
      'website', 'https://groayurveda.com',
      'industry', 'Ayurveda',
      'country', 'India',
      'support_email', null,
      'address', null),
    'Company profile shown across the platform.'),
  ('timezone', to_jsonb('Asia/Kolkata'::text), 'Platform operating timezone.'),
  ('research_preferences', jsonb_build_object(
      'target_lead_types', jsonb_build_array('doctor', 'clinic', 'distributor'),
      'target_regions', jsonb_build_array(),
      'require_manual_verification', true,
      'min_qualification_score', 60,
      'daily_research_limit', 0),
    'Defaults for research campaigns. Automated research is not active in Module 07A.'),
  ('emergency_pause', jsonb_build_object(
      'requested', false,
      'reason', null,
      'requested_at', null,
      'enforced_by_runtime', false),
    'Global emergency pause request flag. Enforcement requires the worker runtime (not yet implemented).');

create table public.operational_budgets (
  id                   uuid primary key default gen_random_uuid(),
  scope                text not null check (scope in ('global', 'agent', 'integration')),
  agent_id             text references public.agents (id) on delete cascade,
  integration_provider text references public.integration_settings (provider) on delete cascade on update cascade,
  period               text not null check (period in ('daily', 'monthly')),
  currency             text not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  limit_amount         numeric(12, 2) not null check (limit_amount >= 0),
  alert_threshold_pct  smallint not null default 80 check (alert_threshold_pct between 1 and 100),
  is_active            boolean not null default true,
  updated_by           uuid references public.profiles (id) on delete set null,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint operational_budgets_scope_target check (
    (scope = 'global'      and agent_id is null     and integration_provider is null) or
    (scope = 'agent'       and agent_id is not null and integration_provider is null) or
    (scope = 'integration' and agent_id is null     and integration_provider is not null)
  )
);

create unique index operational_budgets_target_uniq
  on public.operational_budgets (scope, coalesce(agent_id, ''), coalesce(integration_provider, ''), period);

create trigger operational_budgets_set_updated_at
  before update on public.operational_budgets
  for each row execute function public.set_updated_at();
