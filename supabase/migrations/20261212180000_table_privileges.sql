-- The tables in the first migration have row-level rules, but no one was ever
-- given the right to touch the tables at all (new tables are not opened to the
-- site's database roles by default), so every read by a signed-in person failed
-- with "permission denied". These grants open the tables; the row-level rules
-- still decide which rows each person can see or change.

grant select on public.calendars to anon;
grant select, insert, update, delete on public.calendars to authenticated;

-- A person can add and read their own generations, never change or remove them.
grant select, insert on public.generations to authenticated;
