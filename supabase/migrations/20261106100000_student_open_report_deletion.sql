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
    and reports.status in ('Submitted', 'Under Review', 'In Progress')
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

drop policy if exists "Users can delete their own report evidence" on storage.objects;
drop policy if exists "Users can delete orphaned own report evidence" on storage.objects;
create policy "Users can delete orphaned own report evidence"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'report-evidence'
    and owner_id = (select auth.uid()::text)
    and not exists (
      select 1 from public.reports
      where reports.id::text = (storage.foldername(name))[1]
    )
  );
