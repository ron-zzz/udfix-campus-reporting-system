-- Let any email address be invited, not just @dlsud.edu.ph (for test accounts).
-- Undone by 20261202100000_dlsud_only_again.sql; kept because it was already applied.
--
-- Same as 20261129090000_admin_any_email.sql minus the domain check: an admin_invites row
-- still makes the account an admin.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  chosen_affiliation text;
  has_affiliation boolean;
  invited_admin boolean;
begin
  -- Used up on the spot, so a stale row can't make a later account an admin.
  delete from public.admin_invites where email = lower(coalesce(new.email, ''));
  invited_admin := found;

  chosen_affiliation := new.raw_user_meta_data ->> 'affiliation';
  has_affiliation := coalesce(chosen_affiliation in ('student', 'faculty', 'staff'), false);

  insert into public.profiles (id, display_name, affiliation, affiliation_confirmed, role)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      nullif(split_part(coalesce(new.email, new.phone, ''), '@', 1), ''),
      'User'
    ),
    case when has_affiliation then chosen_affiliation else 'student' end,
    has_affiliation,
    case when invited_admin then 'admin' else 'student' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;
