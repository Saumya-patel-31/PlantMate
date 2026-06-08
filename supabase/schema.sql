-- PlantMate database schema
-- Run this in the Supabase SQL editor (Project → SQL Editor → New query).
-- Safe to re-run: drops are not included, but `create table` will error if the
-- table already exists — comment those out when re-applying.

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  display_name text,
  avatar_url text,
  expo_push_token text,
  created_at timestamp with time zone default now()
);

alter table profiles enable row level security;
create policy "Users can view own profile" on profiles for select using (auth.uid() = id);
create policy "Users can insert own profile" on profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);

-- Auto-create a profile row whenever a new auth user signs up. Runs as the
-- definer (bypasses RLS), so it works even before the user's session exists
-- (e.g. when email confirmation is enabled). This is what guarantees the
-- plants.user_id -> profiles.id foreign key can be satisfied.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- plants
-- ---------------------------------------------------------------------------
create table plants (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  name text not null,
  scientific_name text,
  common_name text,
  family text,
  photo_url text,
  description text,
  care_summary text,
  uses text,
  toxicity text,
  sunlight_needs text,
  watering_frequency_days integer default 7,
  fertilize_frequency_days integer default 30,
  repot_frequency_days integer default 365,
  location text,
  date_acquired date,
  last_watered_at timestamp with time zone,
  last_fertilized_at timestamp with time zone,
  last_repotted_at timestamp with time zone,
  health_status text default 'healthy',
  notes text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

alter table plants enable row level security;
create policy "Users can CRUD own plants" on plants for all using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- care_logs
-- ---------------------------------------------------------------------------
create table care_logs (
  id uuid default gen_random_uuid() primary key,
  plant_id uuid references plants(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  action text not null,
  notes text,
  photo_url text,
  logged_at timestamp with time zone default now()
);

alter table care_logs enable row level security;
create policy "Users can CRUD own care logs" on care_logs for all using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- health_checks
-- ---------------------------------------------------------------------------
create table health_checks (
  id uuid default gen_random_uuid() primary key,
  plant_id uuid references plants(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  photo_url text not null,
  ai_diagnosis text,
  ai_recommendations text,
  health_score integer,
  issues_detected text[],
  checked_at timestamp with time zone default now()
);

alter table health_checks enable row level security;
create policy "Users can CRUD own health checks" on health_checks for all using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- reminders
-- ---------------------------------------------------------------------------
create table reminders (
  id uuid default gen_random_uuid() primary key,
  plant_id uuid references plants(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  type text not null,
  due_at timestamp with time zone not null,
  sent_at timestamp with time zone,
  is_completed boolean default false,
  created_at timestamp with time zone default now()
);

alter table reminders enable row level security;
create policy "Users can CRUD own reminders" on reminders for all using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- storage: plant-photos bucket
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('plant-photos', 'plant-photos', true)
  on conflict (id) do nothing;

create policy "Users can upload plant photos" on storage.objects for insert
  with check (bucket_id = 'plant-photos' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Anyone can view plant photos" on storage.objects for select
  using (bucket_id = 'plant-photos');

create policy "Users can delete own plant photos" on storage.objects for delete
  using (bucket_id = 'plant-photos' and auth.uid()::text = (storage.foldername(name))[1]);
