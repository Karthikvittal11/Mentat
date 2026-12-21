-- A read-only connectivity probe. It takes no input and reads no user data.
create or replace function public.mentat_ready()
returns integer
language sql
stable
security invoker
set search_path = ''
as $$ select 1 $$;

revoke all on function public.mentat_ready() from public;
grant execute on function public.mentat_ready() to anon;
