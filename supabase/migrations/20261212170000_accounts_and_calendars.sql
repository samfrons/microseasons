-- Accounts and saved calendars for "make your own calendar".
--
-- An account is a row in auth.users and nothing more: there is no profiles
-- table to keep in step. A calendar is one row; its 72 seasons, its design and
-- the place data it was written from are read and written together, so they
-- sit in that row as JSON instead of 72 rows in a second table.

create table if not exists public.calendars (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- Address of the calendar's page: /c/<slug>.
  slug text not null unique,
  title text not null,
  place_name text not null,
  country_code text,
  latitude double precision not null,
  longitude double precision not null,
  is_public boolean not null default false,
  -- The place data the calendar was written from (src/lib/almanac/types.ts, PlacePortrait).
  place jsonb not null,
  -- The year plan and design (CalendarPlan), and the 72 seasons (Season[]).
  plan jsonb not null,
  seasons jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists calendars_user_id_idx on public.calendars (user_id, created_at desc);

alter table public.calendars enable row level security;

create policy "Owners read their calendars" on public.calendars
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Anyone reads a public calendar" on public.calendars
  for select to anon, authenticated using (is_public);
create policy "Owners add calendars" on public.calendars
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Owners change their calendars" on public.calendars
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Owners delete their calendars" on public.calendars
  for delete to authenticated using ((select auth.uid()) = user_id);

-- One row per calendar the paid writing service was asked for. The server
-- counts a person's rows from the last day before it starts another, which is
-- what keeps the cost of the service bounded. Rows can be added and read by
-- their owner but never changed or removed, so the count cannot be lowered.
create table if not exists public.generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  place_name text not null,
  ok boolean not null default false,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  cost_usd numeric(8, 4) not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists generations_user_id_idx on public.generations (user_id, created_at desc);

alter table public.generations enable row level security;

create policy "Owners read their generations" on public.generations
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Owners add generations" on public.generations
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- The cost of a finished run is filled in by this function only, so a row's
-- owner cannot rewrite the rest of it.
create or replace function public.finish_generation(gen_id uuid, was_ok boolean, tokens_in integer, tokens_out integer, cost numeric)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.generations
     set ok = was_ok, input_tokens = tokens_in, output_tokens = tokens_out, cost_usd = cost
   where id = gen_id and user_id = (select auth.uid());
$$;

revoke all on function public.finish_generation(uuid, boolean, integer, integer, numeric) from public, anon;
grant execute on function public.finish_generation(uuid, boolean, integer, integer, numeric) to authenticated;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists calendars_touch on public.calendars;
create trigger calendars_touch before update on public.calendars
  for each row execute function public.touch_updated_at();

-- "Delete my account": removes the caller's own account and, through the
-- foreign keys above, every calendar and generation row that belongs to it.
create or replace function public.delete_my_account()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = (select auth.uid());
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
