-- Applied to the live database on 2026-12-14 (Supabase migration "block_profile_role_change").
--
-- Only an admin (or the database owner / the server's service role) may change profiles.role.
-- Row-level security lets a user update their own profile row, and role is a column on that
-- row, so without this trigger a signed-in user could write "admin" into their own role.
--
-- Undo:
--   drop trigger if exists block_profile_role_change on public.profiles;
--   drop function if exists public.block_profile_role_change();

create function public.block_profile_role_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user not in ('postgres', 'supabase_admin', 'service_role')
     and not coalesce(public.is_admin(), false) then
    raise exception 'Only an admin can change a role' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger block_profile_role_change
  before update of role on public.profiles
  for each row
  when (old.role is distinct from new.role)
  execute function public.block_profile_role_change();
