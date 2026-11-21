begin;

-- Admins are the Facilities Management Office (FMO) staff, so the separate
-- facilities role is retired. Stop instead of silently changing anyone's role.
do $$
begin
  if exists (select 1 from public.profiles where role = 'facilities') then
    raise exception 'Reassign facilities accounts to admin or student before applying this migration.';
  end if;
end;
$$;

alter table public.profiles drop constraint profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('student', 'admin'));

drop policy if exists "Users can view their reports and staff can view all reports" on public.reports;
create policy "Users can view their reports and staff can view all reports"
  on public.reports for select to authenticated
  using (
    owner_id = (select auth.uid())
    or (select public.current_app_role()) = 'admin'
  );

drop policy if exists "Staff can update reports" on public.reports;
create policy "Staff can update reports"
  on public.reports for update to authenticated
  using ((select public.current_app_role()) = 'admin')
  with check ((select public.current_app_role()) = 'admin');

commit;
