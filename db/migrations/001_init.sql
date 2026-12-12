-- Primal Beasts schema. Works on Supabase Postgres and plain Postgres 14+.
-- All access goes through the Next.js server using DATABASE_URL (server-only). Row Level Security is enabled
-- with NO policies on every table, so Supabase's public anon/authenticated API roles can read/write nothing.

create extension if not exists pgcrypto;

create table if not exists schema_migrations (id text primary key, applied_at timestamptz not null default now());

-- ---------- Catalog ----------
create table if not exists elements (
  name text primary key,
  family text not null
);

create table if not exists cards (
  number int primary key,
  slug text not null unique,
  name text not null,
  subspecies text,
  card_class text not null check (card_class in ('Dragon','Dinosaur','God')),
  element text not null references elements(name),
  power int not null check (power >= 0),
  hp int not null check (hp >= 0),
  signature_attack jsonb,
  attack1 jsonb,
  attack2 jsonb,
  clarification text,
  corrections jsonb not null default '[]',
  artwork_url text,
  updated_at timestamptz not null default now()
);

create table if not exists items (
  number int primary key,
  slug text not null unique,
  name text not null,
  rarity text not null,
  ability text not null,
  description text,
  artwork_url text,
  updated_at timestamptz not null default now()
);

create table if not exists gameplay_rules (
  id text primary key,          -- e.g. 'quick-1', 'rule-5', 'clar-gods-count-ko'
  kind text not null check (kind in ('quick_start','rule','clarification')),
  position int not null,
  printed text,                 -- verbatim pack text (null for clarifications)
  text text not null
);

-- ---------- Knowledge / business config ----------
create table if not exists product_facts (
  key text primary key,
  label text not null,
  value text not null default '',
  status text not null check (status in ('verified','needs_founder_input')),
  is_public boolean not null default false,
  question text,
  topics text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists feature_statuses (
  key text primary key,
  name text not null,
  status text not null check (status in ('built_verified','built_untested','in_development','planned','not_available')),
  customer_facing boolean not null default true,
  keywords text[] not null default '{}',
  note text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- ---------- Customers & orders (minimal data: audience includes minors) ----------
create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,            -- first name / nickname only
  contact text,                          -- optional WhatsApp number, admin-only
  is_minor boolean,                      -- optional; if true prefer parent contact
  acquisition_channel text check (acquisition_channel in ('whatsapp','school','friends','word_of_mouth','website','other')),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists discount_approvals (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  customer_ref text not null,
  discount_amount int not null check (discount_amount >= 0),
  final_price int not null check (final_price >= 0),
  max_uses int not null default 1 check (max_uses between 1 and 50),
  uses int not null default 0,
  expires_at timestamptz not null,
  requires_bazinga boolean not null default false,
  instruction_text text,
  status text not null default 'active' check (status in ('active','used','revoked','expired')),
  created_at timestamptz not null default now()
);

create table if not exists offers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  discount_amount int not null check (discount_amount > 0 and discount_amount <= 100),
  active boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references customers(id) on delete set null,
  quantity int not null check (quantity between 1 and 100),
  unit_price int not null check (unit_price >= 0),
  discount_per_pack int not null default 0 check (discount_per_pack >= 0),
  total int not null check (total >= 0),
  offer_id uuid references offers(id),
  approval_id uuid references discount_approvals(id),
  channel text check (channel in ('whatsapp','school','friends','word_of_mouth','website','other')),
  campaign_id uuid,
  status text not null default 'received' check (status in ('received','confirmed','paid','delivered','completed','cancelled')),
  notes text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists customer_feedback (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references customers(id) on delete set null,
  source text not null default 'founder',
  text text not null,
  created_at timestamptz not null default now()
);

-- Anonymous daily counter of Order-button taps (no personal data, no cookies).
create table if not exists order_clicks (
  day date not null,
  source text not null default 'site',
  count int not null default 0,
  primary key (day, source)
);

-- ---------- Marketing ----------
create table if not exists campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  channel text not null check (channel in ('whatsapp','school','friends','word_of_mouth','website','other')),
  description text not null default '',
  status text not null default 'proposed' check (status in ('proposed','active','completed','cancelled')),
  is_public boolean not null default false,  -- may the Referee mention it to customers?
  starts_at date,
  ends_at date,
  verified_results text,                     -- only founder-entered evidence
  created_by text not null default 'founder',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table orders drop constraint if exists orders_campaign_fk;
alter table orders add constraint orders_campaign_fk foreign key (campaign_id) references campaigns(id) on delete set null;

-- ---------- Agents ----------
create table if not exists agent_configs (
  agent text primary key check (agent in ('product','growth','referee')),
  display_name text not null,
  role text not null,
  instructions text not null,
  model text not null,
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  source text not null check (source in ('customer','simulation','founder')),
  persona text,
  simulation_run_id uuid,
  review_status text not null default 'unreviewed' check (review_status in ('unreviewed','approved','flagged')),
  review_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists conversation_messages (
  id bigserial primary key,
  conversation_id uuid not null references conversations(id) on delete cascade,
  role text not null check (role in ('customer','referee')),
  content text not null,
  meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists conversation_messages_conv on conversation_messages(conversation_id, id);

create table if not exists agent_messages (
  id bigserial primary key,
  conversation_id uuid references conversations(id) on delete cascade,
  from_agent text not null,
  to_agent text not null,
  kind text not null,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists agent_messages_created on agent_messages(created_at desc);

create table if not exists agent_suggestions (
  id uuid primary key default gen_random_uuid(),
  agent text not null,
  kind text not null,
  title text not null,
  body text not null,
  source text not null default 'ai',   -- 'ai' or 'template'
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  founder_note text,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

create table if not exists escalations (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid references conversations(id) on delete cascade,
  question text not null,
  reason text not null,
  status text not null default 'open' check (status in ('open','answered','dismissed')),
  founder_answer text,
  is_simulated boolean not null default false,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists agent_errors (
  id bigserial primary key,
  agent text not null,
  error text not null,
  context jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists simulation_runs (
  id uuid primary key default gen_random_uuid(),
  mode text not null check (mode in ('rules_only','ai')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  passed int not null default 0,
  failed int not null default 0
);

create table if not exists simulation_results (
  id bigserial primary key,
  run_id uuid not null references simulation_runs(id) on delete cascade,
  persona text not null,
  check_name text not null,
  passed boolean not null,
  details text not null default '',
  transcript jsonb not null default '[]'
);

-- ---------- Security / audit ----------
create table if not exists audit_log (
  id bigserial primary key,
  actor text not null,
  action text not null,
  entity text,
  entity_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists audit_log_created on audit_log(created_at desc);

create table if not exists rate_limits (
  bucket text not null,
  key_hash text not null,
  window_start timestamptz not null,
  count int not null default 0,
  primary key (bucket, key_hash, window_start)
);

-- ---------- Lock everything down for Supabase's public API ----------
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;
