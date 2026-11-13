begin;

alter table public.reports
  drop column if exists department;

update public.reports
set zone = 'IT Area'
where zone = 'IT Dept';

revoke all on public.reports from anon, authenticated;
grant select on public.reports to authenticated;
grant insert (
  owner_id, title, description, category, building, zone, floor, room,
  location_details, severity, anonymous, language, reporter_name,
  ai_confidence, is_duplicate, is_anomaly, duplicate_of, ai_assessment
) on public.reports to authenticated;
grant update (status, severity) on public.reports to authenticated;

commit;
