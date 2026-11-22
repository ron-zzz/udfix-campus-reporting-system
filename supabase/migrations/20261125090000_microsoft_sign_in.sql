-- Only @dlsud.edu.ph accounts may exist, and accounts are added by admins (sign-ups are
-- turned off in Supabase). Written for Microsoft sign-in, whose app code waits on the
-- `microsoft-sign-in` branch; main signs in with email + password and doesn't use the
-- label confirmation below yet.
--
-- An account added without a Student / Faculty / Staff label starts unconfirmed; the
-- Microsoft version asks for the label once, through confirm_own_affiliation().
-- Accounts that already exist count as confirmed.

alter table public.profiles
  add column affiliation_confirmed boolean not null default true;

-- Refuses any account outside DLSU-D (the error cancels the account's creation), and
-- takes the name from "full_name" (Admin API, older sign-ups) or "name" (Microsoft).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  chosen_affiliation text;
  has_affiliation boolean;
begin
  if lower(coalesce(new.email, '')) not like '%@dlsud.edu.ph' then
    raise exception 'Only @dlsud.edu.ph accounts are allowed.';
  end if;

  chosen_affiliation := new.raw_user_meta_data ->> 'affiliation';
  has_affiliation := coalesce(chosen_affiliation in ('student', 'faculty', 'staff'), false);

  insert into public.profiles (id, display_name, affiliation, affiliation_confirmed)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      nullif(split_part(coalesce(new.email, new.phone, ''), '@', 1), ''),
      'User'
    ),
    case when has_affiliation then chosen_affiliation else 'student' end,
    has_affiliation
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

-- The one-time label choice. Only works while the caller's own label is unconfirmed, and
-- only for non-admin accounts, so it can't be used to change a label later.
create or replace function public.confirm_own_affiliation(p_affiliation text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_affiliation is null or p_affiliation not in ('student', 'faculty', 'staff') then
    raise exception 'Affiliation must be student, faculty or staff.';
  end if;

  update public.profiles
  set affiliation = p_affiliation,
      affiliation_confirmed = true
  where id = (select auth.uid())
    and role = 'student'
    and not affiliation_confirmed;

  if not found then
    raise exception 'This account''s label is already set.';
  end if;
end;
$$;

revoke all on function public.confirm_own_affiliation(text) from public, anon;
grant execute on function public.confirm_own_affiliation(text) to authenticated;
