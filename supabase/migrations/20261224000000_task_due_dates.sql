alter table public.tasks add column due_date date;
grant insert (due_date), update (due_date) on public.tasks to authenticated;
