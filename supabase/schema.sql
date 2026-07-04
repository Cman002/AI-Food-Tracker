-- SnapCal cloud backup schema.
-- Run this in the Supabase SQL editor (Project -> SQL -> New query).
--
-- Data-at-rest is encrypted by Supabase/Postgres on managed infrastructure.
-- Row-Level Security below ensures each user can only read/write their own rows.
-- "Delete all data" in the app purges these rows for the signed-in user.

-- ---------------------------------------------------------------------------
-- meals
-- ---------------------------------------------------------------------------
create table if not exists public.meals (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  "timestamp" bigint not null,
  name text not null,
  items jsonb not null default '[]'::jsonb,
  total_calories numeric not null default 0,
  protein numeric not null default 0,
  carbs numeric not null default 0,
  fat numeric not null default 0,
  confidence numeric not null default 0,
  meal_type text not null,
  is_manual_entry boolean not null default false,
  dish_id text,
  cooking_method text,
  meal_context text,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- dishes
-- ---------------------------------------------------------------------------
create table if not exists public.dishes (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  type text not null,
  diameter_cm numeric,
  capacity_ml numeric,
  is_default boolean not null default false,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- settings (one row per user)
-- ---------------------------------------------------------------------------
create table if not exists public.settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  daily_target integer,
  use_health_burn boolean not null default true,
  onboarding_complete boolean not null default false,
  bodyweight_kg numeric,
  protein_target_g_per_kg numeric not null default 1.8,
  dish_tooltip_seen boolean not null default false,
  goal text not null default 'maintain',
  weekly_target integer,
  write_to_health boolean not null default false,
  weight_unit text not null default 'kg',
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- corrections (personal calorie calibration history)
-- ---------------------------------------------------------------------------
create table if not exists public.corrections (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  "timestamp" bigint not null,
  food_name_normalized text not null,
  ai_estimate integer not null,
  user_value integer not null,
  delta integer not null
);

-- ---------------------------------------------------------------------------
-- weight_logs (weigh-ins; scale photos stay device-local)
-- ---------------------------------------------------------------------------
create table if not exists public.weight_logs (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  "timestamp" bigint not null,
  weight_kg numeric not null,
  source text not null default 'manual',
  confidence numeric,
  notes text,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row-Level Security
-- ---------------------------------------------------------------------------
alter table public.meals enable row level security;
alter table public.dishes enable row level security;
alter table public.settings enable row level security;
alter table public.corrections enable row level security;
alter table public.weight_logs enable row level security;

drop policy if exists "own meals" on public.meals;
create policy "own meals" on public.meals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own dishes" on public.dishes;
create policy "own dishes" on public.dishes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own settings" on public.settings;
create policy "own settings" on public.settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own corrections" on public.corrections;
create policy "own corrections" on public.corrections
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own weight_logs" on public.weight_logs;
create policy "own weight_logs" on public.weight_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
