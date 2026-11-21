begin;

-- New reports go straight to Under Review; the separate Submitted step is retired.
-- Workflow: Under Review -> In Progress -> Resolved.

-- Move existing Submitted reports without sending reporters a status notification,
-- adding history rows, or bumping updated_at (the triggers are re-enabled right after).
alter table public.reports disable trigger user;
update public.reports set status = 'Under Review' where status = 'Submitted';
alter table public.reports enable trigger user;

-- Status history: creation events become Under Review, and any event that would
-- now go from a status to the same status is dropped.
update public.report_events set to_status = 'Under Review' where to_status = 'Submitted';
update public.report_events set from_status = 'Under Review' where from_status = 'Submitted';
delete from public.report_events where from_status = to_status;

alter table public.reports alter column status set default 'Under Review';

alter table public.reports drop constraint reports_status_check;
alter table public.reports
  add constraint reports_status_check check (status in ('Under Review', 'In Progress', 'Resolved'));

alter table public.report_events drop constraint report_events_to_status_check;
alter table public.report_events
  add constraint report_events_to_status_check check (to_status in ('Under Review', 'In Progress', 'Resolved'));

-- Students can still delete their own reports until they are resolved.
create or replace function public.delete_own_open_report(p_public_id text)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_report_id uuid;
  evidence_paths text[];
begin
  if (select public.current_app_role()) is distinct from 'student' then
    return null;
  end if;

  select reports.id
  into v_report_id
  from public.reports
  where reports.public_id = p_public_id
    and reports.owner_id = (select auth.uid())
    and reports.status in ('Under Review', 'In Progress')
  for update;

  if v_report_id is null then
    return null;
  end if;

  select coalesce(array_agg(report_images.storage_path), array[]::text[])
  into evidence_paths
  from public.report_images
  where report_images.report_id = v_report_id
    and report_images.uploaded_by = (select auth.uid());

  delete from public.reports
  where reports.id = v_report_id;

  return evidence_paths;
end;
$$;

revoke all on function public.delete_own_open_report(text) from public, anon;
grant execute on function public.delete_own_open_report(text) to authenticated;

commit;
