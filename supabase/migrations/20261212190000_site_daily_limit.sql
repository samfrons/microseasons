-- How many calendars the paid writing service was asked for in the last day,
-- by everyone together. A person can read only their own rows, so the server
-- asks through this function, which hands back one number and nothing else.
-- The site stops writing for the day once that number reaches its limit
-- (CALENDAR_SITE_DAILY_LIMIT, 100 unless set), which caps what a day can cost
-- even if many accounts are created to get round the limit per person.
create or replace function public.generations_last_day()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer from public.generations where created_at > now() - interval '1 day';
$$;

revoke all on function public.generations_last_day() from public, anon;
grant execute on function public.generations_last_day() to authenticated;
