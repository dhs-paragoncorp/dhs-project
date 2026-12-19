create extension if not exists pgcrypto;

create table if not exists public.line_floor_mappings (
  line text primary key,
  lantai integer not null check (lantai in (1, 2, 3)),
  updated_at timestamptz not null default now()
);

create table if not exists public.app_state (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.request_history (
  id text primary key,
  line text,
  lantai integer,
  jenis_media text not null,
  status text not null,
  waktu text,
  waktu_epoch bigint,
  waktu_release text,
  waktu_release_epoch bigint,
  waktu_selesai text,
  dibuat_oleh text,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists request_history_created_at_idx
  on public.request_history (created_at desc);

create table if not exists public.active_requests (
  id text primary key,
  line text,
  lantai integer,
  jenis_media text not null,
  status text not null,
  waktu text,
  waktu_epoch bigint,
  waktu_release text,
  waktu_release_epoch bigint,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.milkrun_events (
  id uuid primary key default gen_random_uuid(),
  work_date date not null default (now() at time zone 'Asia/Jakarta')::date,
  shift text not null,
  ritase text not null,
  event_type text not null check (event_type in ('CHECK_IN', 'CHECK_OUT')),
  driver text,
  plat_nomor text,
  troli_kosong integer not null default 0,
  troli_isi integer not null default 0,
  recorded_at timestamptz not null default now(),
  recorded_by text,
  status text not null default 'ACTIVE',
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists milkrun_unique_active_event_idx
  on public.milkrun_events (work_date, shift, ritase, plat_nomor, event_type)
  where status = 'ACTIVE';

create index if not exists milkrun_events_work_date_idx
  on public.milkrun_events (work_date desc, shift, ritase);

create table if not exists public.ritase_schedules (
  id uuid primary key default gen_random_uuid(),
  shift text not null,
  ritase text not null,
  target_check_in time,
  target_check_out time,
  route_json jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  effective_date date not null default '2026-01-01',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists ritase_schedule_unique_idx
  on public.ritase_schedules (shift, ritase, effective_date);

create table if not exists public.driver_locations (
  id uuid primary key default gen_random_uuid(),
  plat_nomor text not null unique,
  driver_name text,
  latitude double precision not null,
  longitude double precision not null,
  accuracy double precision,
  speed double precision,
  heading double precision,
  active boolean not null default true,
  recorded_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists driver_locations_updated_at_idx
  on public.driver_locations (updated_at desc);

create table if not exists public.milkrun_audit (
  id uuid primary key default gen_random_uuid(),
  milkrun_id uuid,
  action text not null,
  changed_by text,
  reason text,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now()
);

insert into public.line_floor_mappings (line, lantai)
values
  ('STP 01', 1), ('LIP 16', 1), ('BTP 03', 1), ('LIP 09', 1),
  ('VSN 05', 1), ('VMN 06', 1), ('BRP 04', 1), ('VMN 05', 1),
  ('VSN 03', 1), ('BRP 02', 1), ('VAM 03', 1), ('BRP 01', 1),
  ('VMN 07', 1),
  ('EMP 16', 2), ('LIP 11', 2), ('BTP 04', 2), ('LIP 10', 2),
  ('JRP 02', 2), ('FOP 03', 2), ('BTP 01', 2), ('BTP 02', 2),
  ('LIP 18', 2), ('VAM 02', 2), ('SBP 01', 2), ('VMN 04', 2),
  ('LIP 06', 2), ('LIP 08', 2), ('ALP 03', 2), ('LIP 12', 2),
  ('VSN 04', 2), ('SPP 01', 2), ('LIP 14', 2), ('VMN 02', 2)
on conflict (line) do update
set lantai = excluded.lantai,
    updated_at = now();

insert into public.app_state (key, value)
values ('current_shift', '{"shift":"SHIFT 1"}'::jsonb)
on conflict (key) do nothing;
