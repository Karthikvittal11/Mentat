create extension if not exists pg_cron with schema pg_catalog;
create schema if not exists private;

create table public.notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  in_app_enabled boolean not null default true,
  email_enabled boolean not null default false,
  email_address text check (email_address is null or length(email_address) <= 254)
);
alter table public.notification_preferences enable row level security;
revoke all on public.notification_preferences from public, anon, authenticated;
grant select, insert (in_app_enabled, email_enabled, email_address), update (in_app_enabled, email_enabled, email_address) on public.notification_preferences to authenticated;
create policy "Read own notification preferences" on public.notification_preferences for select to authenticated using (user_id = (select auth.uid()));
create policy "Add own notification preferences" on public.notification_preferences for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Edit own notification preferences" on public.notification_preferences for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 120),
  remind_at timestamptz not null,
  fired_at timestamptz,
  created_at timestamptz not null default now()
);
create index reminders_pending on public.reminders(remind_at) where fired_at is null;
create index reminders_owner_time on public.reminders(user_id, remind_at);
alter table public.reminders enable row level security;
revoke all on public.reminders from public, anon, authenticated;
grant select, delete, insert (title, remind_at) on public.reminders to authenticated;
create policy "Read own reminders" on public.reminders for select to authenticated using (user_id = (select auth.uid()));
create policy "Add own reminders" on public.reminders for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Remove own reminders" on public.reminders for delete to authenticated using (user_id = (select auth.uid()));

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reminder_id uuid not null unique references public.reminders(id) on delete cascade,
  title text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index notifications_owner_time on public.notifications(user_id, created_at desc);
alter table public.notifications enable row level security;
revoke all on public.notifications from public, anon, authenticated;
grant select, update (read_at) on public.notifications to authenticated;
create policy "Read own notifications" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "Mark own notifications read" on public.notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create or replace function private.dispatch_due_reminders()
returns void language sql security definer set search_path = '' as $$
  with due as (
    update public.reminders
      set fired_at = now()
      where fired_at is null and remind_at <= now()
      returning id, user_id, title
  )
  insert into public.notifications(user_id, reminder_id, title)
    select due.user_id, due.id, due.title
    from due left join public.notification_preferences pref on pref.user_id = due.user_id
    where coalesce(pref.in_app_enabled, true)
    on conflict (reminder_id) do nothing;
$$;
revoke all on function private.dispatch_due_reminders() from public, anon, authenticated;
select cron.schedule('mentat-due-reminders', '* * * * *', 'select private.dispatch_due_reminders()');
