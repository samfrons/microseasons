-- What the paid writing service has cost in the last seven days, for everyone
-- together, in US dollars. The site refuses to start a new piece of writing
-- when this plus the likely cost of that piece would pass the weekly budget
-- (WRITING_WEEKLY_BUDGET_USD, one dollar unless set).
--
-- A run's cost is filled in when it ends. A run that started in the last
-- quarter of an hour and has no cost yet is probably still going, so it is
-- counted at the estimate the site passes in: that way two people starting at
-- the same moment cannot both slip under the limit.
create or replace function public.writing_spend_last_week(calendar_estimate numeric, reword_estimate numeric)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce((
      select sum(case when cost_usd = 0 and created_at > now() - interval '15 minutes' then calendar_estimate else cost_usd end)
        from public.generations where created_at > now() - interval '7 days'), 0)
    + coalesce((
      select sum(case when cost_usd = 0 and created_at > now() - interval '15 minutes' then reword_estimate else cost_usd end)
        from public.rewordings where created_at > now() - interval '7 days'), 0);
$$;

revoke all on function public.writing_spend_last_week(numeric, numeric) from public, anon;
grant execute on function public.writing_spend_last_week(numeric, numeric) to authenticated;
