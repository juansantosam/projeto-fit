-- Fitness Challenge schema for Supabase

create extension if not exists pgcrypto;

create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  id uuid primary key default gen_random_uuid(),
  meal_day_points integer not null default 1,
  workout_points integer not null default 1,
  extra_types text[] not null default '{}',
  weekly_reset_anchor date null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.checkins (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  checkin_date date not null,
  type text not null,
  status text not null,
  description text null,
  image_url text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint checkins_status_valid check (status in ('confirmed', 'pending', 'failed', 'day_off')),
  constraint checkins_unique_day_type unique (participant_id, checkin_date, type)
);

create index if not exists checkins_participant_date_idx
  on public.checkins (participant_id, checkin_date desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists checkins_set_updated_at on public.checkins;
create trigger checkins_set_updated_at
before update on public.checkins
for each row
execute procedure public.set_updated_at();

drop trigger if exists app_settings_set_updated_at on public.app_settings;
create trigger app_settings_set_updated_at
before update on public.app_settings
for each row
execute procedure public.set_updated_at();

alter table public.participants disable row level security;
alter table public.checkins disable row level security;
alter table public.app_settings disable row level security;

insert into public.app_settings (id, meal_day_points, workout_points, extra_types)
values ('f3df7d8c-2b12-4b7d-8e11-9ed9e3b77f01', 1, 1, '{}')
on conflict (id) do nothing;

insert into public.participants (name, slug)
values
  ('Juan', 'juan'),
  ('Arilson', 'arilson'),
  ('João', 'joao'),
  ('Joice', 'joice'),
  ('Eric', 'eric'),
  ('Rianna', 'rianna')
on conflict (slug) do nothing;

insert into storage.buckets (id, name, public)
values ('checkins', 'checkins', true)
on conflict (id) do nothing;

drop policy if exists "Public read checkins" on storage.objects;
create policy "Public read checkins"
on storage.objects for select
using (bucket_id = 'checkins');

drop policy if exists "Public upload checkins" on storage.objects;
create policy "Public upload checkins"
on storage.objects for insert
with check (bucket_id = 'checkins');

drop policy if exists "Public update checkins" on storage.objects;
create policy "Public update checkins"
on storage.objects for update
using (bucket_id = 'checkins');

drop policy if exists "Public delete checkins" on storage.objects;
create policy "Public delete checkins"
on storage.objects for delete
using (bucket_id = 'checkins');

