begin;

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;

revoke all on public.reports from anon, authenticated;
revoke update (
  id, public_id, owner_id, title, description, category, building, zone, floor,
  room, location_details, severity, status, department, anonymous, language,
  reporter_name, ai_confidence, is_duplicate, is_anomaly, duplicate_of,
  ai_assessment, created_at, updated_at
) on public.reports from anon, authenticated;
grant select on public.reports to authenticated;
grant insert (
  owner_id, title, description, category, building, zone, floor, room,
  location_details, severity, department, anonymous, language, reporter_name,
  ai_confidence, is_duplicate, is_anomaly, duplicate_of, ai_assessment
) on public.reports to authenticated;
grant update (status, severity, department) on public.reports to authenticated;

drop policy if exists "Staff can update reports" on public.reports;
create policy "Staff can update reports"
  on public.reports for update to authenticated
  using ((select public.current_app_role()) in ('facilities', 'admin'))
  with check ((select public.current_app_role()) in ('facilities', 'admin'));

revoke all on public.report_comments from anon, authenticated;
grant select on public.report_comments to authenticated;
grant insert (report_id, author_id, content) on public.report_comments to authenticated;

revoke all on public.report_events from anon, authenticated;
grant select on public.report_events to authenticated;

revoke all on public.report_images from anon, authenticated;
grant select on public.report_images to authenticated;
grant insert (report_id, uploaded_by, storage_path, file_name, mime_type, size_bytes)
  on public.report_images to authenticated;

revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

drop policy if exists "Users can delete evidence for reports they can view" on storage.objects;
create policy "Users can delete their own report evidence"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'report-evidence'
    and owner_id = (select auth.uid()::text)
    and exists (
      select 1 from public.reports
      where reports.id::text = (storage.foldername(name))[1]
    )
  );

commit;
