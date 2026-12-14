-- NUZHA QATAR – core schema
-- Works on Supabase Postgres (production) and embedded PGlite (local demo mode).
-- All timestamps are timestamptz (stored in UTC, displayed in Asia/Qatar).

-- ───────────────────────── Admin & security ─────────────────────────
create table if not exists admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null default '',
  password_hash text not null,
  role text not null default 'editor' check (role in ('owner','editor','viewer')),
  active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists admin_notifications (
  id uuid primary key default gen_random_uuid(),
  severity text not null default 'error' check (severity in ('info','warning','error')),
  source text not null,
  title text not null,
  body text not null default '',
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create table if not exists job_locks (
  name text primary key,
  holder text not null,
  acquired_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table if not exists scheduled_job_logs (
  id uuid primary key default gen_random_uuid(),
  job text not null,
  run_id uuid,
  level text not null default 'info' check (level in ('info','warn','error')),
  message text not null,
  context jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists scheduled_job_logs_job_idx on scheduled_job_logs (job, created_at desc);

-- ───────────────────────── Translations ─────────────────────────
create table if not exists site_translations (
  key text not null,
  locale text not null check (locale in ('en','ar')),
  value text not null,
  updated_at timestamptz not null default now(),
  primary key (key, locale)
);

-- ───────────────────────── Hotels ─────────────────────────
create table if not exists hotel_providers (
  id text primary key,                         -- 'booking', 'expedia', 'agoda', 'hotelscom', 'tripcom', 'demo'
  name text not null,
  kind text not null check (kind in ('api','affiliate_link','demo')),
  enabled boolean not null default true,
  api_status text not null default 'not_configured'
    check (api_status in ('not_configured','active','error','disabled','link_only')),
  min_refresh_hours integer not null default 12,
  website text,
  notes text,
  last_attempt_at timestamptz,
  last_success_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists amenities (
  code text primary key,
  name_en text not null,
  name_ar text not null,
  is_filter boolean not null default false
);

create table if not exists hotels (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_en text not null,
  name_ar text not null default '',
  description_en text not null default '',
  description_ar text not null default '',
  area text not null,                           -- destination slug: doha, west-bay, lusail, the-pearl, msheireb, al-wakrah, al-khor, sealine ...
  address_en text not null default '',
  address_ar text not null default '',
  lat double precision,
  lng double precision,
  star_rating numeric(2,1),
  guest_rating numeric(3,1),                    -- 0–10 scale
  review_count integer,
  phone text,
  email text,
  website text,
  check_in_from text,
  check_out_until text,
  child_policy_en text,
  child_policy_ar text,
  extra_bed_policy_en text,
  extra_bed_policy_ar text,
  categories text[] not null default '{}',      -- budget, luxury, family, beachfront, romantic, business
  images jsonb not null default '[]'::jsonb,    -- [{url, alt, credit}]
  popularity integer not null default 0,
  is_demo boolean not null default false,
  is_sponsored boolean not null default false,
  status text not null default 'active' check (status in ('active','hidden')),
  info_updated_at timestamptz,                  -- last successful property-information refresh
  next_sync_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists hotels_area_idx on hotels (area);

-- Provider identifiers: prevents duplicate hotels when several providers list the same property.
create table if not exists hotel_provider_refs (
  hotel_id uuid not null references hotels(id) on delete cascade,
  provider_id text not null references hotel_providers(id) on delete cascade,
  external_id text not null,
  provider_url text,
  last_seen_at timestamptz not null default now(),
  primary key (provider_id, external_id)
);
create index if not exists hotel_provider_refs_hotel_idx on hotel_provider_refs (hotel_id);

create table if not exists hotel_amenities (
  hotel_id uuid not null references hotels(id) on delete cascade,
  amenity_code text not null references amenities(code) on delete cascade,
  primary key (hotel_id, amenity_code)
);

create table if not exists room_categories (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null references hotels(id) on delete cascade,
  code text not null,                           -- normalised: standard, deluxe, suite, family, villa
  name_en text not null,
  name_ar text not null default '',
  description_en text not null default '',
  description_ar text not null default '',
  max_occupancy integer,
  bed_type text,
  unique (hotel_id, code)
);

create table if not exists hotel_offers (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null references hotels(id) on delete cascade,
  provider_id text not null references hotel_providers(id) on delete cascade,
  room_code text not null,
  room_name text not null,
  check_in date not null,
  check_out date not null,
  adults integer not null,
  children integer not null default 0,
  rooms integer not null default 1,
  meal_plan text not null check (meal_plan in ('room_only','breakfast','half_board','full_board','all_inclusive')),
  cancellation text not null check (cancellation in ('free','partial','non_refundable','unknown')),
  cancellation_text text,
  free_cancel_until timestamptz,
  base_price numeric(12,2) not null,
  taxes_fees numeric(12,2),                     -- null = provider did not state taxes
  total_price numeric(12,2) not null,
  price_per_night numeric(12,2) not null,
  currency text not null default 'QAR',
  booking_url text not null,
  promotion_text text,
  availability text not null default 'unknown' check (availability in ('available','limited','sold_out','unknown')),
  data_status text not null check (data_status in ('live','cached','demo')),
  verify_status text not null default 'pending' check (verify_status in ('verified','pending','failed','expired')),
  last_verified_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (hotel_id, provider_id, room_code, meal_plan, cancellation, check_in, check_out, adults, children, rooms)
);
create index if not exists hotel_offers_query_idx on hotel_offers (check_in, check_out, adults, children, rooms);
create index if not exists hotel_offers_hotel_idx on hotel_offers (hotel_id);

-- Date/occupancy windows the scheduled sync keeps fresh (upcoming weekends, event dates, popular searches).
create table if not exists tracked_searches (
  check_in date not null,
  check_out date not null,
  adults integer not null,
  children integer not null default 0,
  rooms integer not null default 1,
  reason text not null default 'search',
  hits integer not null default 1,
  last_requested_at timestamptz not null default now(),
  primary key (check_in, check_out, adults, children, rooms)
);

create table if not exists hotel_sync_runs (
  id uuid primary key default gen_random_uuid(),
  trigger text not null check (trigger in ('cron','manual','retry')),
  slot text,                                    -- e.g. 2026-12-15T00:00+03:00 for scheduled runs
  status text not null default 'running' check (status in ('running','success','partial','failed','skipped')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  hotels_total integer not null default 0,
  hotels_updated integer not null default 0,
  hotels_created integer not null default 0,
  offers_refreshed integer not null default 0,
  offers_expired integer not null default 0,
  failures integer not null default 0,
  initiated_by text,
  summary jsonb not null default '{}'::jsonb
);
create unique index if not exists hotel_sync_runs_slot_uq on hotel_sync_runs (slot) where trigger = 'cron';

create table if not exists hotel_sync_provider_results (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references hotel_sync_runs(id) on delete cascade,
  provider_id text not null references hotel_providers(id) on delete cascade,
  status text not null check (status in ('success','failed','skipped','not_configured','rate_limited')),
  attempts integer not null default 0,
  hotels_seen integer not null default 0,
  hotels_updated integer not null default 0,
  hotels_created integer not null default 0,
  offers_refreshed integer not null default 0,
  offers_expired integer not null default 0,
  error text,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create table if not exists outbound_clicks (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid,
  hotel_id uuid,
  provider_id text,
  kind text not null default 'hotel_offer',
  created_at timestamptz not null default now()
);

-- ───────────────────────── Events ─────────────────────────
create table if not exists event_categories (
  code text primary key,
  group_code text not null check (group_code in ('sports','entertainment','cultural','exhibitions','food','tourism','seasonal')),
  name_en text not null,
  name_ar text not null
);

create table if not exists event_venues (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_en text not null,
  name_ar text not null default '',
  area text not null,
  address text,
  lat double precision,
  lng double precision,
  website text,
  indoor boolean,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists event_sources (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  kind text not null check (kind in ('ics','rss','json','manual')),
  url text,
  website text,
  trusted boolean not null default false,       -- trusted official sources may auto-approve
  auto_approve boolean not null default false,
  enabled boolean not null default true,
  refresh_hours integer not null default 24,
  priority integer not null default 5,
  last_checked_at timestamptz,
  last_success_at timestamptz,
  last_error text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  source_id uuid references event_sources(id) on delete set null,
  source_external_id text,
  title_en text not null,
  title_ar text not null default '',
  description_en text not null default '',
  description_ar text not null default '',
  category_code text not null references event_categories(code),
  venue_id uuid references event_venues(id) on delete set null,
  venue_text text,
  area text,
  start_at timestamptz not null,
  end_at timestamptz,
  all_day boolean not null default false,
  timing_text text,
  price_min numeric(10,2),
  price_max numeric(10,2),
  currency text default 'QAR',
  is_free boolean,                              -- null = not verified
  ticket_url text,
  official_url text,
  image_url text,
  family_friendly boolean,
  indoor boolean,
  status text not null default 'scheduled' check (status in ('scheduled','postponed','cancelled','completed')),
  review_status text not null default 'pending' check (review_status in ('pending','approved','rejected')),
  verification text not null default 'unverified' check (verification in ('verified','unverified')),
  needs_review_reason text,
  content_hash text,
  is_demo boolean not null default false,
  is_sponsored boolean not null default false,
  link_ok boolean,
  link_checked_at timestamptz,
  last_seen_in_source_at timestamptz,
  last_checked_at timestamptz,
  last_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists events_source_uq on events (source_id, source_external_id) where source_external_id is not null;
create index if not exists events_start_idx on events (start_at);

create table if not exists event_sync_runs (
  id uuid primary key default gen_random_uuid(),
  trigger text not null check (trigger in ('cron','manual','retry')),
  slot text,
  status text not null default 'running' check (status in ('running','success','partial','failed','skipped')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  events_seen integer not null default 0,
  events_created integer not null default 0,
  events_updated integer not null default 0,
  events_cancelled integer not null default 0,
  events_postponed integer not null default 0,
  events_completed integer not null default 0,
  flagged_for_review integer not null default 0,
  failures integer not null default 0,
  initiated_by text,
  summary jsonb not null default '{}'::jsonb
);
create unique index if not exists event_sync_runs_slot_uq on event_sync_runs (slot) where trigger = 'cron';

create table if not exists event_sync_source_results (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references event_sync_runs(id) on delete cascade,
  source_id uuid not null references event_sources(id) on delete cascade,
  status text not null check (status in ('success','failed','skipped')),
  attempts integer not null default 0,
  events_seen integer not null default 0,
  events_created integer not null default 0,
  events_updated integer not null default 0,
  error text,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

-- ───────────────────────── Tourism ─────────────────────────
create table if not exists tourism_categories (
  code text primary key,
  name_en text not null,
  name_ar text not null,
  description_en text not null default '',
  description_ar text not null default ''
);

create table if not exists destinations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_en text not null,
  name_ar text not null default '',
  summary_en text not null default '',
  summary_ar text not null default '',
  description_en text not null default '',
  description_ar text not null default '',
  area text not null,
  lat double precision,
  lng double precision,
  attractions_en text[] not null default '{}',
  attractions_ar text[] not null default '{}',
  experiences_en text[] not null default '{}',
  experiences_ar text[] not null default '{}',
  visitor_types text[] not null default '{}',   -- families, couples, culture, adventure, budget, luxury
  duration_en text,
  duration_ar text,
  official_url text,
  image_url text,
  image_credit text,
  is_free boolean,                              -- null = check official site
  featured boolean not null default false,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists destination_categories (
  destination_id uuid not null references destinations(id) on delete cascade,
  category_code text not null references tourism_categories(code) on delete cascade,
  primary key (destination_id, category_code)
);

-- ───────────────────────── Visitors (optional) ─────────────────────────
-- Favourites work without registration (stored in the browser). This table is ready for optional accounts later.
create table if not exists user_favourites (
  id uuid primary key default gen_random_uuid(),
  user_ref text not null,
  item_type text not null check (item_type in ('hotel','event','destination')),
  item_id text not null,
  created_at timestamptz not null default now(),
  unique (user_ref, item_type, item_id)
);
