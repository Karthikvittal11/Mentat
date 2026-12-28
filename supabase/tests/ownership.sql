-- Run only on development, with a role that can create transaction-local fixtures.
begin;
insert into auth.users (id) values ('465799b1-9660-4452-83f7-bbc0d261624d'), ('0052a9f6-664b-4c81-b626-42a7c22be1cb');
set local role authenticated;
set local request.jwt.claim.sub='465799b1-9660-4452-83f7-bbc0d261624d';
insert into public.profiles(display_name) values ('Test user');
insert into public.tasks(name,tag,priority) values ('Private test','Work','High');
do $$
begin
 if (select count(*) from public.profiles)<>1 or (select count(*) from public.tasks)<>1 then raise exception 'Missing own data'; end if;
 update public.tasks set done=true, priority='Low';
 if not found then raise exception 'Owner update failed'; end if;
end $$;
set local request.jwt.claim.sub='0052a9f6-664b-4c81-b626-42a7c22be1cb';
do $$
begin
 if exists(select from public.profiles) or exists(select from public.tasks) then raise exception 'Cross-account read'; end if;
 update public.profiles set display_name='changed';
 if found then raise exception 'Cross-account profile write'; end if;
 update public.tasks set name='changed', priority='Low';
 if found then raise exception 'Cross-account task write'; end if;
 delete from public.tasks;
 if found then raise exception 'Cross-account delete'; end if;
 if has_column_privilege('authenticated','public.tasks','user_id','INSERT,UPDATE')
 or has_column_privilege('authenticated','public.profiles','id','INSERT,UPDATE')
 or has_table_privilege('anon','public.tasks','SELECT,INSERT,UPDATE,DELETE')
 or has_table_privilege('anon','public.profiles','SELECT,INSERT,UPDATE,DELETE') then raise exception 'Excess grants'; end if;
end $$;
rollback;
