alter table public.reports
  alter column severity set default 'Concerning';

alter table public.reports
  drop constraint if exists reports_severity_check;

update public.reports
set severity = 'Concerning'
where severity = 'Moderate';

alter table public.reports
  add constraint reports_severity_check
  check (severity in ('Severe', 'Concerning', 'Mild'));
