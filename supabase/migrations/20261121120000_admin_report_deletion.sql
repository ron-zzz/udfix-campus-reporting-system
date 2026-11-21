-- Lets administrators permanently delete reports that haven't reached repair work yet
-- (status Under Review). The reporter is notified, with an optional reason.
-- Returns the report's evidence paths so the app can remove the files from storage,
-- or null when the caller isn't an admin or the report can't be deleted.
create or replace function public.admin_delete_report(p_public_id text, p_reason text default null)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_report_id uuid;
  v_owner_id uuid;
  v_reason text := nullif(trim(coalesce(p_reason, '')), '');
  evidence_paths text[];
begin
  if (select public.current_app_role()) is distinct from 'admin' then
    return null;
  end if;

  select reports.id, reports.owner_id
  into v_report_id, v_owner_id
  from public.reports
  where reports.public_id = p_public_id
    and reports.status = 'Under Review'
  for update;

  if v_report_id is null then
    return null;
  end if;

  select coalesce(array_agg(report_images.storage_path), array[]::text[])
  into evidence_paths
  from public.report_images
  where report_images.report_id = v_report_id;

  -- Other reports marked as duplicates of this one would otherwise point at nothing.
  update public.reports
  set duplicate_of = null
  where reports.duplicate_of in (v_report_id::text, p_public_id);

  -- report_id stays null so the message survives the delete cascade.
  insert into public.notifications (recipient_id, report_id, title, body, type, author_name)
  values (
    v_owner_id,
    null,
    'Report removed',
    'Report ' || p_public_id || ' was removed by an administrator.'
      || coalesce(' Reason: ' || v_reason, ''),
    'info',
    'Admin'
  );

  -- Comments, status history, image records and linked notifications cascade.
  delete from public.reports
  where reports.id = v_report_id;

  return evidence_paths;
end;
$$;

revoke all on function public.admin_delete_report(text, text) from public, anon;
grant execute on function public.admin_delete_report(text, text) to authenticated;

drop policy if exists "Admins can delete report evidence" on storage.objects;
create policy "Admins can delete report evidence"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'report-evidence'
    and (select public.current_app_role()) = 'admin'
  );
