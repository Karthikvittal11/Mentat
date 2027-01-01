alter table public.calendar_events
  add column series_id uuid not null default gen_random_uuid(),
  add column recurrence text not null default 'none'
    check (recurrence in ('none', 'daily', 'weekly', 'monthly'));

create index calendar_events_owner_series on public.calendar_events(user_id, series_id);

grant insert (series_id, recurrence), update (recurrence)
  on public.calendar_events to authenticated;
