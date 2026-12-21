-- Run as the migration owner, after provisioning a dedicated mentat_app login.
begin;
create schema if not exists mentat;
create table mentat.tasks (
    id uuid primary key default gen_random_uuid(),
    owner uuid not null references auth.users(id) on delete cascade,
    title text not null check (length(trim(title)) between 1 and 160),
    category text not null check (category in ('Personal','Work','Health','Study')),
    priority text not null check (priority in ('Low','Medium','High')),
    due date not null,
    done boolean not null default false,
    created_at timestamptz not null default now()
);
create index tasks_owner_due on mentat.tasks(owner, due);
alter table mentat.tasks enable row level security;
alter table mentat.tasks force row level security;
create policy own_tasks on mentat.tasks for all to mentat_app
    using (owner = nullif(current_setting('mentat.user_id', true),'')::uuid)
    with check (owner = nullif(current_setting('mentat.user_id', true),'')::uuid);
grant usage on schema mentat to mentat_app;
grant select, insert, update, delete on mentat.tasks to mentat_app;
commit;
