-- Run only on an isolated restore target after importing roles, schema and data.
-- The local Supabase stack may grant table-wide access when restored tables are created.
begin;

revoke all on public.profiles from public, anon, authenticated;
grant select, insert (display_name), update (display_name)
  on public.profiles to authenticated;

revoke all on public.tasks from public, anon, authenticated;
grant select, delete,
  insert (name, tag, due_date, priority),
  update (name, tag, done, due_date, priority)
  on public.tasks to authenticated;

commit;
