create table public.profiles (
  id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  display_name text not null check (length(btrim(display_name)) between 1 and 60),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
grant select, insert (display_name), update (display_name) on public.profiles to authenticated;

create policy "Own profile" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "Create own profile" on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));
create policy "Edit own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
