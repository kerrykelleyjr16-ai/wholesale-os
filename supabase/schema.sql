-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Buyers
create table buyers (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  company text,
  phone text,
  email text,
  source text,
  notes text,
  active boolean default true,
  created_at timestamptz default now(),
  target_markets text[] default '{}',
  property_types text[] default '{}',
  min_price numeric,
  max_price numeric,
  condition_max text check (condition_max in ('light','moderate','heavy')),
  min_beds numeric,
  min_baths numeric,
  strategy text check (strategy in ('flip','rental','BRRRR','buy-hold')),
  target_margin numeric,
  target_roi numeric,
  cap_rate numeric,
  max_rehab numeric,
  financing text,
  proof_of_funds text
);

-- Leads
create table leads (
  id uuid primary key default uuid_generate_v4(),
  address text not null,
  city text,
  state text,
  zip text,
  county text,
  property_type text,
  beds numeric,
  baths numeric,
  sqft numeric,
  year_built numeric,
  lot_size numeric,
  source text,
  owner_name text,
  owner_phone text,
  owner_email text,
  skip_trace_status text check (skip_trace_status in ('pending','done')),
  motivation_signals text[] default '{}',
  stage text not null default 'New' check (stage in (
    'New','Skip Traced','Contacted','Responded',
    'Qualified','Analyzed','Matched','Offer Made',
    'Under Contract','Assigned','Closed'
  )),
  created_at timestamptz default now(),
  -- Unique constraint enables upsert deduplication on bulk import
  constraint leads_address_zip_unique unique (address, zip)
);

-- Deals
create table deals (
  id uuid primary key default uuid_generate_v4(),
  lead_id uuid references leads(id) on delete cascade,
  arv numeric,
  comps jsonb,
  repair_level text check (repair_level in ('light','moderate','heavy')),
  repair_estimate numeric,
  asking_price numeric,
  mao numeric,
  mao_override numeric,
  mao_override_reason text,
  assignment_fee numeric default 10000,
  offer_price numeric,
  matched_buyer_ids uuid[] default '{}',
  analysis_notes text,
  analyzed_at timestamptz
);

-- Conversations
create table conversations (
  id uuid primary key default uuid_generate_v4(),
  lead_id uuid references leads(id) on delete cascade,
  channel text not null check (channel in ('sms','email')),
  direction text not null check (direction in ('inbound','outbound')),
  body text not null,
  ai_generated boolean default false,
  motivation_score integer check (motivation_score between 0 and 100),
  sentiment text check (sentiment in ('positive','neutral','negative')),
  consent_status text,
  opted_out boolean default false,
  created_at timestamptz default now()
);

-- Disable RLS for all tables (single-user internal tool, no auth in v1)
-- Add per-user policies here when auth is introduced
alter table buyers disable row level security;
alter table leads disable row level security;
alter table deals disable row level security;
alter table conversations disable row level security;
