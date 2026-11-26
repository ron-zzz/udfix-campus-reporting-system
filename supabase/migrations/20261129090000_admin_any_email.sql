-- FMO admin accounts may use any email address; student, faculty and staff accounts still
-- need @dlsud.edu.ph.
--
-- The API (server/accounts.js) writes the address here right before it invites an admin.
-- When that account is created, handle_new_user() uses the row up, lets the address through
-- and makes the account an admin. Only the API's service role can write here (RLS on, no
-- policies, no grants), so nobody can let an address through from the browser.

create table public.admin_invites (
  email text primary key,
  created_at timestamptz not null default now()
);

alter table public.admin_invites enable row level security;
revoke all on public.admin_invites from anon, authenticated;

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
  -- Used up on the spot, so a stale row can't let the address in again later.
  delete from public.admin_invites where email = lower(coalesce(new.email, ''));
  invited_admin := found;

  if lower(coalesce(new.email, '')) not like '%@dlsud.edu.ph' and not invited_admin then
    raise exception 'Only @dlsud.edu.ph accounts are allowed, apart from FMO admins invited on the Accounts page.';
  end if;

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
