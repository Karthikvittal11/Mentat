alter table public.tasks
  add column priority text not null default 'Medium'
  check (priority in ('Low', 'Medium', 'High'));
grant insert (priority), update (priority) on public.tasks to authenticated;
