-- GRO AI WORKFORCE — Module 07A
-- Migration 0003: research campaigns, lead sources, leads, verifications, qualifications
-- Leads hold PROFESSIONAL / BUSINESS contact data only (public listings, direct
-- business submissions, referrals). Never store patient data, health data,
-- personal (non-business) phone numbers/emails, or government ID numbers.

create table public.research_campaigns (
  id                uuid primary key default gen_random_uuid(),
  name              text not null check (char_length(name) between 3 and 160),
  description       text,
  target_lead_type  text check (target_lead_type in ('doctor', 'clinic', 'distributor', 'mixed')),
  target_regions    text[] not null default '{}',
  status            text not null default 'draft'
                      check (status in ('draft', 'approved', 'running', 'paused', 'completed', 'cancelled')),
  approved_by       uuid references public.profiles (id) on delete set null,
  approved_at       timestamptz,
  starts_on         date,
  ends_on           date,
  created_by        uuid references public.profiles (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint research_campaigns_dates check (ends_on is null or starts_on is null or ends_on >= starts_on),
  constraint research_campaigns_run_requires_approval check (
    status not in ('approved', 'running', 'paused', 'completed') or approved_at is not null
  )
);

create index research_campaigns_status_idx on public.research_campaigns (status);

create trigger research_campaigns_set_updated_at
  before update on public.research_campaigns
  for each row execute function public.set_updated_at();

create table public.lead_sources (
  id                uuid primary key default gen_random_uuid(),
  name              text not null unique,
  source_type       text not null
                      check (source_type in ('manual_entry', 'public_directory', 'business_website', 'referral', 'trade_event', 'direct_submission', 'other')),
  url               text check (url is null or url ~* '^https?://'),
  is_permitted      boolean not null default false,
  compliance_notes  text,
  created_by        uuid references public.profiles (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create trigger lead_sources_set_updated_at
  before update on public.lead_sources
  for each row execute function public.set_updated_at();

create table public.leads (
  id                       uuid primary key default gen_random_uuid(),
  lead_type                text not null check (lead_type in ('doctor', 'clinic', 'distributor')),
  organization_name        text check (organization_name is null or char_length(organization_name) <= 200),
  contact_name             text check (contact_name is null or char_length(contact_name) <= 160),
  designation              text check (designation is null or char_length(designation) <= 120),
  specialization           text check (specialization is null or char_length(specialization) <= 160),
  -- Publicly listed professional registration (e.g. state Ayurveda council). Not a personal ID.
  professional_registration text check (professional_registration is null or char_length(professional_registration) <= 64),
  business_email           text check (business_email is null or business_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  business_phone           text check (business_phone is null or business_phone ~ '^\+?[0-9 ()-]{6,20}$'),
  website                  text check (website is null or website ~* '^https?://'),
  address_line             text check (address_line is null or char_length(address_line) <= 300),
  city                     text,
  state                    text,
  postal_code              text check (postal_code is null or postal_code ~ '^[0-9A-Za-z -]{3,10}$'),
  country                  text not null default 'India',
  status                   text not null default 'new'
                             check (status in ('new', 'pending_verification', 'verified', 'rejected', 'qualified', 'disqualified', 'archived')),
  pipeline_stage           text not null default 'none'
                             check (pipeline_stage in ('none', 'prospect', 'contacted', 'interested', 'negotiation', 'won', 'lost')),
  data_basis               text not null
                             check (data_basis in ('public_business_listing', 'direct_business_submission', 'professional_referral', 'trade_event')),
  source_id                uuid references public.lead_sources (id) on delete set null,
  campaign_id              uuid references public.research_campaigns (id) on delete set null,
  assigned_to              uuid references public.profiles (id) on delete set null,
  notes                    text check (notes is null or char_length(notes) <= 4000),
  created_by               uuid references public.profiles (id) on delete set null,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  constraint leads_has_identity check (organization_name is not null or contact_name is not null)
);

create index leads_type_status_idx    on public.leads (lead_type, status);
create index leads_status_idx         on public.leads (status);
create index leads_pipeline_idx       on public.leads (pipeline_stage) where pipeline_stage <> 'none';
create index leads_city_idx           on public.leads (lower(city));
create index leads_campaign_idx       on public.leads (campaign_id);
create index leads_source_idx         on public.leads (source_id);
create index leads_created_at_idx     on public.leads (created_at desc);
create unique index leads_business_email_uniq on public.leads (lower(business_email)) where business_email is not null;

create trigger leads_set_updated_at
  before update on public.leads
  for each row execute function public.set_updated_at();

create table public.lead_verifications (
  id                 uuid primary key default gen_random_uuid(),
  lead_id            uuid not null references public.leads (id) on delete cascade,
  method             text not null check (method in ('manual_review', 'website_check', 'directory_check', 'phone_listing_check', 'agent_automated')),
  result             text not null check (result in ('verified', 'failed', 'inconclusive')),
  evidence_url       text check (evidence_url is null or evidence_url ~* '^https?://'),
  notes              text,
  verified_by_agent  text references public.agents (id) on delete set null,
  verified_by_user   uuid references public.profiles (id) on delete set null,
  created_at         timestamptz not null default now(),
  constraint lead_verifications_actor check (verified_by_agent is not null or verified_by_user is not null)
);

create index lead_verifications_lead_idx on public.lead_verifications (lead_id, created_at desc);

create table public.lead_qualifications (
  id                  uuid primary key default gen_random_uuid(),
  lead_id             uuid not null references public.leads (id) on delete cascade,
  score               smallint not null check (score between 0 and 100),
  tier                text not null check (tier in ('A', 'B', 'C', 'unqualified')),
  criteria            jsonb not null default '{}'::jsonb check (jsonb_typeof(criteria) = 'object'),
  notes               text,
  qualified_by_agent  text references public.agents (id) on delete set null,
  qualified_by_user   uuid references public.profiles (id) on delete set null,
  created_at          timestamptz not null default now(),
  constraint lead_qualifications_actor check (qualified_by_agent is not null or qualified_by_user is not null)
);

create index lead_qualifications_lead_idx on public.lead_qualifications (lead_id, created_at desc);
