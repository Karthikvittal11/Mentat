create table public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 120),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  constraint calendar_events_time_order check (ends_at > starts_at)
);
create index calendar_events_owner_start on public.calendar_events(user_id, starts_at, id);
alter table public.calendar_events enable row level security;
revoke all on public.calendar_events from public, anon, authenticated;
grant select, delete, insert (title, starts_at, ends_at), update (title, starts_at, ends_at) on public.calendar_events to authenticated;
create policy "Read own calendar events" on public.calendar_events for select to authenticated using (user_id = (select auth.uid()));
create policy "Add own calendar events" on public.calendar_events for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Edit own calendar events" on public.calendar_events for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Remove own calendar events" on public.calendar_events for delete to authenticated using (user_id = (select auth.uid()));
