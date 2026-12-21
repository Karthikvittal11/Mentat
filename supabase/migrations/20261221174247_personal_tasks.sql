create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 90),
  tag text not null check (tag in ('Work','Personal','Study')),
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index tasks_owner_created on public.tasks(user_id, created_at desc, id);
alter table public.tasks enable row level security;
revoke all on public.tasks from public, anon, authenticated;
grant select, delete, insert (name, tag), update (name, tag, done) on public.tasks to authenticated;

create policy "Read own tasks" on public.tasks for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Add own tasks" on public.tasks for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Edit own tasks" on public.tasks for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Remove own tasks" on public.tasks for delete to authenticated
  using (user_id = (select auth.uid()));
