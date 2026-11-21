-- Display-only account labels: students, faculty and staff share the same access.
-- Access is still decided by profiles.role ('student' or 'admin'); affiliation never
-- appears in a policy or permission check.

alter table public.profiles
  add column affiliation text not null default 'student'
    check (affiliation in ('student', 'faculty', 'staff'));

-- No update grant: the label is chosen at sign-up and only changed by a project
-- administrator in the SQL Editor (like role).

-- New accounts take the affiliation picked on the Register page (sign-up metadata).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, affiliation)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(split_part(coalesce(new.email, new.phone, ''), '@', 1), ''),
      'User'
    ),
    case
      when new.raw_user_meta_data ->> 'affiliation' in ('student', 'faculty', 'staff')
        then new.raw_user_meta_data ->> 'affiliation'
      else 'student'
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

-- Each report keeps the reporter's label from when it was submitted, so staff can see
-- it. Anonymous reports keep none. Set only by the trigger below: the column is not in
-- the client's insert or update grants.
alter table public.reports
  add column reporter_affiliation text
    check (reporter_affiliation in ('student', 'faculty', 'staff'));

create or replace function public.set_report_reporter_affiliation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.reporter_affiliation := case
    when new.anonymous then null
    else (select affiliation from public.profiles where id = new.owner_id)
  end;
  return new;
end;
$$;

revoke all on function public.set_report_reporter_affiliation() from public, anon, authenticated;

create trigger reports_set_reporter_affiliation
  before insert on public.reports
  for each row execute function public.set_report_reporter_affiliation();
