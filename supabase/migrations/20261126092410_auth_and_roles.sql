-- =============================================================================
-- Role helpers, profile creation on signup, role-change guards
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Role helpers (PRD §5.3)
-- current_app_role() is SECURITY DEFINER so RLS policies on `profiles` can call
-- it without recursing into profiles' own RLS. It only ever returns the role of
-- the calling user (auth.uid()), so it leaks nothing about other users.
-- -----------------------------------------------------------------------------
create function public.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles as p
  where p.id = (select auth.uid());
$$;

create function public.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(public.current_app_role() = 'admin', false);
$$;

create function public.is_staff_or_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select public.current_app_role() is not null;
$$;

-- Only signed-in users may call them; anon never needs them.
revoke execute on function public.current_app_role() from public, anon;
revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.is_staff_or_admin() from public, anon;
grant execute on function public.current_app_role() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_staff_or_admin() to authenticated;

-- -----------------------------------------------------------------------------
-- Create a profile for every new auth user.
-- The role is ALWAYS the column default ('staff'); it is never read from
-- user metadata, because users can edit their own metadata.
-- -----------------------------------------------------------------------------
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep profiles.email in sync if a user changes their email in Auth.
create function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end;
$$;

revoke execute on function public.handle_user_email_change() from public, anon, authenticated;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();

-- -----------------------------------------------------------------------------
-- Role guards (PRD §5.4)
-- 1. Only an admin can change anyone's role (including their own).
-- 2. The last admin cannot be demoted.
-- Requests from the app run as the `authenticated` role. Maintenance work in
-- the SQL editor / seed runs as `postgres` and is trusted, so rule 1 only
-- applies to API roles. Rule 2 applies to everyone.
-- Errors use the message as a stable key that src/lib/errors.ts maps to i18n.
-- -----------------------------------------------------------------------------
create function public.guard_profile_role_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is not distinct from old.role then
    return new;
  end if;

  if current_user in ('authenticated', 'anon') and not public.is_admin() then
    raise exception using
      errcode = '42501',
      message = 'role_change_forbidden',
      hint = 'Only admins can change roles.';
  end if;

  if old.role = 'admin' and new.role <> 'admin' then
    -- Lock all admin rows so two admins can't demote each other at the same time.
    perform 1 from public.profiles where role = 'admin' for update;

    if not exists (
      select 1 from public.profiles where role = 'admin' and id <> old.id
    ) then
      raise exception using
        errcode = 'P0001',
        message = 'last_admin',
        hint = 'The store must keep at least one admin.';
    end if;
  end if;

  return new;
end;
$$;

revoke execute on function public.guard_profile_role_change() from public, anon, authenticated;

create trigger profiles_guard_role_change
  before update of role on public.profiles
  for each row execute function public.guard_profile_role_change();
