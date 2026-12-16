-- Each time a calendar's owner asks for one entry to be written again, the
-- request and the three wordings it produced are recorded here. The count of
-- a person's rows in the last day is their daily allowance; the stored
-- wordings are what the site saves when the owner picks one, so a wording can
-- only be saved if the writing service really offered it.
create table if not exists public.rewordings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  calendar_id uuid not null references public.calendars (id) on delete cascade,
  season_id integer not null check (season_id between 1 and 72),
  options jsonb not null default '[]'::jsonb,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  cost_usd numeric(8, 4) not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists rewordings_user_id_idx on public.rewordings (user_id, created_at desc);

alter table public.rewordings enable row level security;

create policy "Owners read their rewordings" on public.rewordings
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Owners add rewordings" on public.rewordings
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- A person can add and read their own rows, never change or remove them.
grant select, insert on public.rewordings to authenticated;

-- The wordings and their cost are filled in by this function only, once, so a
-- row's owner cannot put wordings of their own into it.
create or replace function public.finish_rewording(rew_id uuid, opts jsonb, tokens_in integer, tokens_out integer, cost numeric)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.rewordings
     set options = opts, input_tokens = tokens_in, output_tokens = tokens_out, cost_usd = cost
   where id = rew_id and user_id = (select auth.uid()) and options = '[]'::jsonb;
$$;

revoke all on function public.finish_rewording(uuid, jsonb, integer, integer, numeric) from public, anon;
grant execute on function public.finish_rewording(uuid, jsonb, integer, integer, numeric) to authenticated;

-- How many entries everyone together asked to have written again in the last
-- day, so the site can stop for the day at a limit (REWORD_SITE_DAILY_LIMIT).
create or replace function public.rewordings_last_day()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer from public.rewordings where created_at > now() - interval '1 day';
$$;

revoke all on function public.rewordings_last_day() from public, anon;
grant execute on function public.rewordings_last_day() to authenticated;
