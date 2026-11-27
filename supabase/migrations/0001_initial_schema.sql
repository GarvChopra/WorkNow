-- WorkNow MVP v1 — Initial PostgreSQL Schema for Supabase
-- Strictly limited to the 6 approved blue-collar professions.
-- Includes all 16 core entities, indexes, RLS policies, and atomic booking confirmation RPC.

create extension if not exists "pgcrypto";

-- ============================================================================
-- ENUMS
-- ============================================================================
create type user_role as enum ('worker', 'employer', 'admin');
create type language_code as enum ('en', 'hi');
create type verification_status as enum ('unverified', 'pending', 'verified', 'rejected');
create type skill_verification_source as enum ('self_reported', 'verified');
create type employer_type as enum (
  'individual',
  'contractor',
  'local_business',
  'shopkeeper',
  'property_manager',
  'event_organiser'
);
create type job_status as enum (
  'open',
  'partially_filled',
  'filled',
  'in_progress',
  'completed',
  'cancelled',
  'disputed'
);
create type booking_status as enum (
  'open',
  'offer_received',
  'accepted',
  'confirmed',
  'in_progress',
  'completed',
  'payment_pending',
  'paid',
  'cancelled',
  'disputed'
);
create type payment_method as enum ('cash', 'upi', 'cash_or_upi');
create type payment_timeline as enum ('same_day', 'next_day', 'weekly');
create type payment_record_status as enum ('pending', 'confirmed', 'disputed');
create type dispute_category as enum ('payment', 'safety', 'no_show', 'fraud', 'misconduct', 'other');
create type dispute_status as enum ('open', 'under_review', 'resolved', 'dismissed');

-- ============================================================================
-- 1. USERS
-- ============================================================================
create table public.users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique,
  phone text not null unique,
  full_name text not null,
  role user_role not null,
  preferred_language language_code not null default 'en',
  is_onboarded boolean not null default false,
  is_suspended boolean not null default false,
  suspension_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_users_role on public.users(role);
create index idx_users_phone on public.users(phone);

-- ============================================================================
-- 2. SKILLS (Master table — strictly 6 approved MVP categories)
-- ============================================================================
create table public.skills (
  slug text primary key check (
    slug in ('carpenter', 'general_helper', 'painter', 'plumber', 'electrician', 'loading_unloading')
  ),
  name_en text not null,
  name_hi text not null,
  description_en text not null,
  description_hi text not null,
  is_active boolean not null default true,
  sort_order int not null default 0
);

-- ============================================================================
-- 3. LOCATIONS (Curated localities + user coordinates)
-- ============================================================================
create table public.locations (
  id uuid primary key default gen_random_uuid(),
  city text not null,
  locality text not null,
  state text not null,
  latitude double precision not null,
  longitude double precision not null,
  is_operational boolean not null default false,
  is_demo_location boolean not null default false,
  unique(city, locality)
);

create index idx_locations_city on public.locations(city);

-- ============================================================================
-- 4. WORKER PROFILES
-- ============================================================================
create table public.worker_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users(id) on delete cascade,
  worker_code text not null unique, -- Portable Work Passport ID, e.g. WN-DEL-1001
  primary_skill text not null references public.skills(slug),
  years_of_experience int not null default 0 check (years_of_experience >= 0 and years_of_experience <= 60),
  current_city text not null default 'Delhi',
  current_locality text not null default 'Civil Lines',
  home_city text,
  latitude double precision,
  longitude double precision,
  preferred_radius_km int not null default 10 check (preferred_radius_km between 1 and 50),
  expected_daily_wage int not null default 600 check (expected_daily_wage >= 100),
  has_own_tools boolean not null default false,
  tools_list text[] not null default '{}',
  profile_photo_url text,
  verification_status verification_status not null default 'unverified',
  is_adult_confirmed boolean not null default false,
  location_consent_granted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_worker_profiles_city_skill on public.worker_profiles(current_city, primary_skill);

-- ============================================================================
-- 5. WORKER SKILLS (Distinguishes self_reported vs verified)
-- ============================================================================
create table public.worker_skills (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.worker_profiles(id) on delete cascade,
  skill_slug text not null references public.skills(slug),
  is_primary boolean not null default false,
  verification_source skill_verification_source not null default 'self_reported',
  verified_by uuid references public.users(id),
  verified_at timestamptz,
  unique(worker_id, skill_slug)
);

-- ============================================================================
-- 6. WORKER AVAILABILITY
-- ============================================================================
create table public.worker_availability (
  worker_id uuid primary key references public.worker_profiles(id) on delete cascade,
  is_available boolean not null default false,
  last_toggled_at timestamptz not null default now(),
  available_from_hour int not null default 7 check (available_from_hour between 0 and 23),
  available_to_hour int not null default 20 check (available_to_hour between 1 and 24)
);

-- ============================================================================
-- 7. EMPLOYER PROFILES
-- ============================================================================
create table public.employer_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users(id) on delete cascade,
  business_name text,
  employer_type employer_type not null default 'individual',
  current_city text not null default 'Delhi',
  current_locality text not null default 'Civil Lines',
  latitude double precision,
  longitude double precision,
  verification_status verification_status not null default 'unverified',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 8. JOBS (Supports single & bulk multi-worker requirements)
-- ============================================================================
create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references public.employer_profiles(id) on delete cascade,
  skill_slug text not null references public.skills(slug),
  title text not null,
  description text not null,
  workers_required int not null default 1 check (workers_required between 1 and 50),
  city text not null,
  locality text not null,
  approximate_area text not null,
  private_worksite_address text not null,
  latitude double precision not null,
  longitude double precision not null,
  start_date date not null,
  start_time time not null,
  duration_hours numeric(4,1) not null check (duration_hours > 0 and duration_hours <= 24),
  wage_per_worker int not null check (wage_per_worker >= 100),
  tools_required boolean not null default false,
  tools_description text,
  payment_method payment_method not null default 'cash_or_upi',
  payment_timeline payment_timeline not null default 'same_day',
  safety_requirements text,
  status job_status not null default 'open',
  cancellation_reason text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_jobs_city_skill_status on public.jobs(city, skill_slug, status);
create index idx_jobs_employer on public.jobs(employer_id);

-- ============================================================================
-- 9. JOB OFFERS (Deterministic match & manual admin dispatch log)
-- ============================================================================
create table public.job_offers (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  worker_id uuid not null references public.worker_profiles(id) on delete cascade,
  match_score int not null default 0,
  distance_km numeric(5,2),
  source text not null default 'auto_match' check (source in ('auto_match', 'worker_browse', 'admin_manual')),
  status text not null default 'offer_received' check (status in ('offer_received', 'accepted', 'declined', 'expired')),
  decline_reason text,
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  unique(job_id, worker_id)
);

-- ============================================================================
-- 10. BOOKINGS (Individual worker lifecycle separated from job status)
-- ============================================================================
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  worker_id uuid not null references public.worker_profiles(id) on delete cascade,
  employer_id uuid not null references public.employer_profiles(id) on delete cascade,
  agreed_wage int not null check (agreed_wage >= 100),
  status booking_status not null default 'accepted',
  worker_completed_at timestamptz,
  employer_completed_at timestamptz,
  cancelled_by uuid references public.users(id),
  cancellation_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(job_id, worker_id)
);

create index idx_bookings_worker_status on public.bookings(worker_id, status);
create index idx_bookings_job_status on public.bookings(job_id, status);

-- ============================================================================
-- 11. ATTENDANCE
-- ============================================================================
create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  checked_in_at timestamptz,
  checked_out_at timestamptz,
  confirmed_by_employer boolean not null default false,
  on_time boolean,
  notes text
);

-- ============================================================================
-- 12. PAYMENT RECORDS (Direct Cash/UPI confirmation log only — NO escrow/custody)
-- ============================================================================
create table public.payment_records (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  worker_id uuid not null references public.worker_profiles(id) on delete cascade,
  employer_id uuid not null references public.employer_profiles(id) on delete cascade,
  amount int not null check (amount >= 0),
  method payment_method not null default 'cash',
  status payment_record_status not null default 'pending',
  employer_confirmed_at timestamptz,
  worker_confirmed_at timestamptz,
  reference_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_payments_worker_status on public.payment_records(worker_id, status);

-- ============================================================================
-- 13. REVIEWS (Recorded employer feedback; reviewable/disputable)
-- ============================================================================
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  worker_id uuid not null references public.worker_profiles(id) on delete cascade,
  employer_id uuid not null references public.employer_profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text,
  is_disputed boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 14. NOTIFICATIONS
-- ============================================================================
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  type text not null,
  title_en text not null,
  title_hi text not null,
  body_en text not null,
  body_hi text not null,
  related_job_id uuid references public.jobs(id) on delete set null,
  related_booking_id uuid references public.bookings(id) on delete set null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index idx_notifications_user_read on public.notifications(user_id, is_read);

-- ============================================================================
-- 15. VERIFICATION RECORDS (Audit log — no sensitive raw IDs exposed publicly)
-- ============================================================================
create table public.verification_records (
  id uuid primary key default gen_random_uuid(),
  subject_user_id uuid not null references public.users(id) on delete cascade,
  subject_type text not null check (subject_type in ('worker', 'employer', 'worker_skill')),
  skill_slug text references public.skills(slug),
  status verification_status not null,
  reviewed_by uuid references public.users(id),
  notes text,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 16. DISPUTES & FRAUD REPORTS
-- ============================================================================
create table public.disputes (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings(id) on delete set null,
  job_id uuid references public.jobs(id) on delete set null,
  raised_by uuid not null references public.users(id) on delete cascade,
  target_user_id uuid references public.users(id) on delete set null,
  category dispute_category not null,
  description text not null,
  status dispute_status not null default 'open',
  resolved_by uuid references public.users(id),
  resolution_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- ATOMIC BOOKING CONFIRMATION RPC (Prevents overbooking & schedule overlap)
-- ============================================================================
create or replace function public.confirm_worker_booking(p_booking_id uuid, p_employer_user_id uuid)
returns public.bookings
language plpgsql
security definer
as $$
declare
  v_booking public.bookings;
  v_job public.jobs;
  v_confirmed_count int;
  v_overlap_count int;
begin
  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Booking not found';
  end if;

  select * into v_job from public.jobs where id = v_booking.job_id for update;
  if v_booking.status <> 'accepted' then
    raise exception 'Booking must be in accepted status to confirm';
  end if;

  select count(*) into v_confirmed_count
  from public.bookings
  where job_id = v_job.id
    and status in ('confirmed', 'in_progress', 'completed', 'payment_pending', 'paid');

  if v_confirmed_count >= v_job.workers_required then
    raise exception 'Job worker quota already filled';
  end if;

  select count(*) into v_overlap_count
  from public.bookings b
  join public.jobs j on j.id = b.job_id
  where b.worker_id = v_booking.worker_id
    and b.id <> v_booking.id
    and b.status in ('confirmed', 'in_progress')
    and j.start_date = v_job.start_date;

  if v_overlap_count > 0 then
    raise exception 'Worker already has a confirmed assignment on this date';
  end if;

  update public.bookings
  set status = 'confirmed', updated_at = now()
  where id = p_booking_id
  returning * into v_booking;

  update public.jobs
  set status = case
    when (v_confirmed_count + 1) >= workers_required then 'filled'::job_status
    else 'partially_filled'::job_status
  end,
  updated_at = now()
  where id = v_job.id;

  return v_booking;
end;
$$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.users enable row level security;
alter table public.worker_profiles enable row level security;
alter table public.worker_skills enable row level security;
alter table public.worker_availability enable row level security;
alter table public.employer_profiles enable row level security;
alter table public.jobs enable row level security;
alter table public.job_offers enable row level security;
alter table public.bookings enable row level security;
alter table public.attendance enable row level security;
alter table public.payment_records enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;
alter table public.verification_records enable row level security;
alter table public.disputes enable row level security;

-- Helper function to check admin role safely
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1 from public.users
    where auth_user_id = auth.uid() and role = 'admin' and is_suspended = false
  );
$$;

-- Users: self read/update (cannot self-promote to admin), admins full access
create policy "users_select_self_or_admin" on public.users
  for select using (auth_user_id = auth.uid() or public.is_admin());

create policy "users_update_self_safe" on public.users
  for update using (auth_user_id = auth.uid())
  with check (role <> 'admin');

-- Worker profiles: authenticated read (no sensitive docs stored here), self write
create policy "worker_profiles_read_auth" on public.worker_profiles
  for select using (auth.uid() is not null);

create policy "worker_profiles_write_self" on public.worker_profiles
  for all using (
    exists (select 1 from public.users u where u.id = user_id and u.auth_user_id = auth.uid())
    or public.is_admin()
  );

-- Employer profiles: authenticated read, self write
create policy "employer_profiles_read_auth" on public.employer_profiles
  for select using (auth.uid() is not null);

create policy "employer_profiles_write_self" on public.employer_profiles
  for all using (
    exists (select 1 from public.users u where u.id = user_id and u.auth_user_id = auth.uid())
    or public.is_admin()
  );

-- Notifications: strictly owner only
create policy "notifications_owner" on public.notifications
  for all using (
    exists (select 1 from public.users u where u.id = user_id and u.auth_user_id = auth.uid())
    or public.is_admin()
  );

-- Disputes: creator, target, or admin
create policy "disputes_participant_or_admin" on public.disputes
  for select using (
    exists (select 1 from public.users u where u.id in (raised_by, target_user_id) and u.auth_user_id = auth.uid())
    or public.is_admin()
  );
