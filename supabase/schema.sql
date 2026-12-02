-- =============================================================================
-- Meridian PathLab Management System — Production Supabase PostgreSQL Schema
-- Project Ref: jwthvmymvpdyejucipim
-- Supports all 7 Personas: Receptionist, Clinician, Biopsy, Pathologist, Doctor, Admin, Patient
-- =============================================================================

-- 1. Instant App State Bridge Table (enables immediate 1-click live sync from browser app)
create table if not exists public.plms_app_state (
  id text primary key default 'meridian_primary',
  state_json jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.plms_app_state enable row level security;

drop policy if exists "plms_state_read" on public.plms_app_state;
create policy "plms_state_read" on public.plms_app_state
  for select using (true);

drop policy if exists "plms_state_write" on public.plms_app_state;
create policy "plms_state_write" on public.plms_app_state
  for all using (true) with check (true);

-- 2. Normalized Relational Tables (Patients, Doctors, Appointments, Test Orders, Slots, Audit Logs)
create table if not exists public.patients (
  id text primary key,
  name text not null,
  age int not null check (age between 1 and 120),
  gender text not null,
  phone text not null,
  email text,
  city text default 'Bengaluru',
  blood_group text,
  family_members jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.doctors (
  id text primary key,
  full_name text not null,
  email text not null,
  phone text not null,
  city text default 'Bengaluru',
  registration_number text,
  qualification text,
  specialization text not null,
  experience_years int default 0,
  clinic_name text,
  clinic_address text,
  preferred_channel text default 'Email + WhatsApp',
  status text not null default 'Draft' check (status in ('Draft', 'Pending Review', 'Approved', 'Rejected')),
  submitted_at timestamptz,
  reviewed_by text,
  reviewed_at timestamptz,
  review_reason text,
  documents jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.appointments (
  id text primary key,
  patient_id text not null references public.patients(id) on delete cascade,
  assigned_doctor_id text references public.doctors(id),
  appointment_date date not null,
  time_slot text,
  booking_source text not null,
  collection_mode text default 'Walk-in Lab',
  phlebotomist text,
  referring_doctor text,
  payment_status text not null default 'Paid',
  payment_mode text,
  total_amount numeric(10,2) not null default 0,
  review_started boolean not null default false,
  doctor_inspection_report jsonb,
  doctor_approval jsonb,
  doctor_mismatch_note jsonb,
  pathologist_review jsonb not null default '{}'::jsonb,
  signature jsonb,
  critical_acks jsonb not null default '[]'::jsonb,
  released_at timestamptz,
  released_by text,
  notifications jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.test_orders (
  id text primary key,
  appointment_id text not null references public.appointments(id) on delete cascade,
  test_code text not null,
  department text not null check (department in ('Clinical', 'Biopsy')),
  sample_id text not null,
  barcode_scanned boolean not null default false,
  sample_rejected jsonb,
  collection_date text,
  received_date text,
  clinical_history text,
  status text not null default 'Pending',
  current_draft jsonb not null default '{}'::jsonb,
  versions jsonb not null default '[]'::jsonb,
  correction_requests jsonb not null default '[]'::jsonb,
  individual_report_id text,
  dispatches jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.booked_slots (
  id uuid primary key default gen_random_uuid(),
  doctor_id text not null references public.doctors(id) on delete cascade,
  slot_date date not null,
  time_slot text not null,
  appointment_id text references public.appointments(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (doctor_id, slot_date, time_slot)
);

create table if not exists public.audit_logs (
  id text primary key,
  logged_at text not null,
  actor text not null,
  role text not null,
  action text not null,
  record_ref text not null,
  details text,
  created_at timestamptz not null default now()
);

-- Enable RLS on relational tables
alter table public.patients enable row level security;
alter table public.doctors enable row level security;
alter table public.appointments enable row level security;
alter table public.test_orders enable row level security;
alter table public.booked_slots enable row level security;
alter table public.audit_logs enable row level security;
