begin;

update public.reports
set zone = 'ICTC Building'
where zone in ('IT Area', 'IT Dept');

commit;
