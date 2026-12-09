-- ============================================================================
-- TravelTattoo Initial Database Schema, RLS Policies & Storage Buckets
-- Run this migration in your Supabase SQL Editor or via Supabase CLI.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Tables
-- ----------------------------------------------------------------------------

create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  role text not null default 'admin',
  created_at timestamptz not null default now()
);

create table if not exists public.artists (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  role_title text not null,
  bio text not null,
  styles text[] not null default '{}',
  awards text[] not null default '{}',
  avatar_url text not null default '',
  portfolio_urls text[] not null default '{}',
  is_owner boolean not null default false,
  is_active boolean not null default true,
  daily_available boolean not null default true,
  max_daily_bookings integer not null default 1 check (max_daily_bookings >= 1),
  display_order integer not null default 100,
  created_at timestamptz not null default now()
);

create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  tagline text not null,
  description text not null default '',
  price_usd numeric(10, 2) not null check (price_usd > 0),
  nights integer not null check (nights >= 1),
  session_scope text not null,
  inclusions text[] not null default '{}',
  is_featured boolean not null default false,
  is_active boolean not null default true,
  display_order integer not null default 100,
  created_at timestamptz not null default now()
);

create table if not exists public.addons (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  category text not null default 'pain_management',
  description text not null,
  medical_disclaimer text not null default '',
  price_usd numeric(10, 2) not null check (price_usd >= 0),
  is_active boolean not null default true,
  display_order integer not null default 100,
  created_at timestamptz not null default now()
);

create table if not exists public.blackout_dates (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid references public.artists(id) on delete cascade,
  blocked_date date not null,
  reason text not null default '',
  created_at timestamptz not null default now()
);

create unique index if not exists idx_blackout_studio_unique
  on public.blackout_dates (blocked_date)
  where artist_id is null;

create unique index if not exists idx_blackout_artist_unique
  on public.blackout_dates (artist_id, blocked_date)
  where artist_id is not null;

create table if not exists public.studio_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  client_name text not null,
  client_email text not null,
  selected_styles text[] not null default '{}',
  placement text not null,
  size_estimate text not null,
  idea_description text not null,
  reference_image_paths text[] not null default '{}',
  matched_artist_id uuid references public.artists(id) on delete set null,
  status text not null default 'NEW' check (status in ('NEW', 'CONTACTED', 'CONVERTED', 'ARCHIVED')),
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  confirmation_token text not null unique,
  package_id uuid not null references public.packages(id) on delete restrict,
  artist_id uuid references public.artists(id) on delete set null,
  assessment_id uuid references public.assessments(id) on delete set null,
  start_date date not null,
  addon_ids uuid[] not null default '{}',
  package_price_usd numeric(10, 2) not null,
  addons_price_usd numeric(10, 2) not null default 0,
  total_price_usd numeric(10, 2) not null,
  deposit_amount_usd numeric(10, 2) not null,
  exchange_rate_cop numeric(12, 2) not null,
  deposit_amount_cop_cents bigint not null check (deposit_amount_cop_cents > 0),
  balance_due_usd numeric(10, 2) not null,
  client_name text not null,
  client_email text not null,
  client_phone text not null,
  client_location text not null,
  status text not null default 'PENDING_PAYMENT' check (
    status in (
      'PENDING_PAYMENT',
      'CONFIRMED',
      'PAYMENT_FAILED',
      'RESCHEDULED',
      'CANCELLED',
      'COMPLETED'
    )
  ),
  policy_version text not null,
  policy_accepted_at timestamptz not null,
  client_ip text not null default '',
  client_user_agent text not null default '',
  internal_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bookings_start_date_status
  on public.bookings (start_date, status);

create index if not exists idx_bookings_artist_date
  on public.bookings (artist_id, start_date, status);

create table if not exists public.consultations (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  scheduled_start_utc timestamptz not null,
  scheduled_end_utc timestamptz not null,
  client_timezone text not null,
  meeting_url text not null,
  status text not null default 'SCHEDULED' check (
    status in ('SCHEDULED', 'RESCHEDULED', 'COMPLETED', 'CANCELLED')
  ),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create unique index if not exists idx_consultations_active_slot_unique
  on public.consultations (scheduled_start_utc)
  where status in ('SCHEDULED', 'RESCHEDULED');

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  provider text not null default 'wompi',
  wompi_transaction_id text unique,
  wompi_reference text not null,
  payment_method_type text not null default '',
  amount_in_cents bigint not null,
  currency text not null default 'COP',
  status text not null,
  raw_webhook_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_payments_booking_id
  on public.payments (booking_id);

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  location text not null,
  preferred_style text not null default '',
  preferred_month text not null default '',
  requested_date date,
  requested_artist_id uuid references public.artists(id) on delete set null,
  message text not null,
  status text not null default 'NEW' check (status in ('NEW', 'CONTACTED', 'CONVERTED', 'ARCHIVED')),
  created_at timestamptz not null default now()
);

-- Updated_at trigger for bookings
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_bookings_updated_at on public.bookings;
create trigger trg_bookings_updated_at
  before update on public.bookings
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Admin Helper & Row Level Security (RLS)
-- ----------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

alter table public.admin_users enable row level security;
alter table public.artists enable row level security;
alter table public.packages enable row level security;
alter table public.addons enable row level security;
alter table public.blackout_dates enable row level security;
alter table public.studio_settings enable row level security;
alter table public.assessments enable row level security;
alter table public.bookings enable row level security;
alter table public.consultations enable row level security;
alter table public.payments enable row level security;
alter table public.inquiries enable row level security;

-- Public read-only catalog & availability policies
drop policy if exists "Public can read active artists" on public.artists;
create policy "Public can read active artists"
  on public.artists for select
  using (is_active = true);

drop policy if exists "Public can read active packages" on public.packages;
create policy "Public can read active packages"
  on public.packages for select
  using (is_active = true);

drop policy if exists "Public can read active addons" on public.addons;
create policy "Public can read active addons"
  on public.addons for select
  using (is_active = true);

drop policy if exists "Public can read blackout dates" on public.blackout_dates;
create policy "Public can read blackout dates"
  on public.blackout_dates for select
  using (true);

drop policy if exists "Public can read studio settings" on public.studio_settings;
create policy "Public can read studio settings"
  on public.studio_settings for select
  using (true);

-- Admin full access across all tables
drop policy if exists "Admins manage admin_users" on public.admin_users;
create policy "Admins manage admin_users"
  on public.admin_users for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins manage artists" on public.artists;
create policy "Admins manage artists"
  on public.artists for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins manage packages" on public.packages;
create policy "Admins manage packages"
  on public.packages for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins manage addons" on public.addons;
create policy "Admins manage addons"
  on public.addons for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins manage blackout_dates" on public.blackout_dates;
create policy "Admins manage blackout_dates"
  on public.blackout_dates for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins manage studio_settings" on public.studio_settings;
create policy "Admins manage studio_settings"
  on public.studio_settings for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins manage assessments" on public.assessments;
create policy "Admins manage assessments"
  on public.assessments for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins manage bookings" on public.bookings;
create policy "Admins manage bookings"
  on public.bookings for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins manage consultations" on public.consultations;
create policy "Admins manage consultations"
  on public.consultations for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins manage payments" on public.payments;
create policy "Admins manage payments"
  on public.payments for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins manage inquiries" on public.inquiries;
create policy "Admins manage inquiries"
  on public.inquiries for all
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 3. Storage Buckets & Policies
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'artist-portfolios',
    'artist-portfolios',
    true,
    10485760,
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'assessment-references',
    'assessment-references',
    false,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp']
  )
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- artist-portfolios: public read, admin write/update/delete
drop policy if exists "Public read artist portfolios" on storage.objects;
create policy "Public read artist portfolios"
  on storage.objects for select
  using (bucket_id = 'artist-portfolios');

drop policy if exists "Admins upload artist portfolios" on storage.objects;
create policy "Admins upload artist portfolios"
  on storage.objects for insert
  with check (bucket_id = 'artist-portfolios' and public.is_admin());

drop policy if exists "Admins update artist portfolios" on storage.objects;
create policy "Admins update artist portfolios"
  on storage.objects for update
  using (bucket_id = 'artist-portfolios' and public.is_admin());

drop policy if exists "Admins delete artist portfolios" on storage.objects;
create policy "Admins delete artist portfolios"
  on storage.objects for delete
  using (bucket_id = 'artist-portfolios' and public.is_admin());

-- assessment-references: private bucket; server uploads via service role, admins can read/delete
drop policy if exists "Admins read assessment references" on storage.objects;
create policy "Admins read assessment references"
  on storage.objects for select
  using (bucket_id = 'assessment-references' and public.is_admin());

drop policy if exists "Admins delete assessment references" on storage.objects;
create policy "Admins delete assessment references"
  on storage.objects for delete
  using (bucket_id = 'assessment-references' and public.is_admin());

-- ----------------------------------------------------------------------------
-- 4. Schema & Table Grants for Supabase API Roles
-- ----------------------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant all on all routines in schema public to service_role;

grant select on public.artists, public.packages, public.addons, public.blackout_dates, public.studio_settings to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

grant execute on function public.is_admin() to anon, authenticated, service_role;

alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
