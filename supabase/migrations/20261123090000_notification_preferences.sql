-- Per-user notification preferences, enforced by the triggers that create notifications.
-- Everything defaults to on, so existing accounts keep receiving what they did before.
alter table public.profiles
  add column notify_status_updates boolean not null default true,
  add column notify_comments boolean not null default true,
  add column notify_severe_reports boolean not null default true;

-- Users may change only these three columns, and only on their own profile.
grant update (notify_status_updates, notify_comments, notify_severe_reports)
  on public.profiles to authenticated;

create policy "Users can update their own notification preferences"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Status notifications (including "Report submitted") respect notify_status_updates.
create or replace function public.notify_report_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  wants_updates boolean;
begin
  select coalesce(notify_status_updates, true)
  into wants_updates
  from public.profiles
  where id = new.owner_id;

  if wants_updates is false then
    return new;
  end if;

  if tg_op = 'INSERT' then
    insert into public.notifications (recipient_id, report_id, title, body, type)
    values (
      new.owner_id,
      new.id,
      'Report submitted',
      new.public_id || ' has been submitted for review.',
      'info'
    );
  elsif new.status is distinct from old.status then
    insert into public.notifications (recipient_id, report_id, title, body, type)
    values (
      new.owner_id,
      new.id,
      'Report status updated',
      'Report ' || new.public_id || ' is now marked as ' || new.status || '.',
      case when new.severity = 'Severe' then 'critical' else 'info' end
    );
  end if;
  return new;
end;
$$;

revoke all on function public.notify_report_status_change() from public, anon, authenticated;

-- Comment notifications respect notify_comments.
create or replace function public.notify_report_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  report_owner uuid;
  report_public_id text;
  wants_comments boolean;
begin
  select reports.owner_id, reports.public_id, coalesce(profiles.notify_comments, true)
  into report_owner, report_public_id, wants_comments
  from public.reports
  left join public.profiles on profiles.id = reports.owner_id
  where reports.id = new.report_id;

  if report_owner is not null and report_owner <> new.author_id and wants_comments then
    insert into public.notifications (
      recipient_id, report_id, title, body, type, author_name
    )
    values (
      report_owner,
      new.report_id,
      'New comment added',
      new.author_name || ' commented on report ' || report_public_id || '.',
      'success',
      new.author_name
    );
  end if;
  return new;
end;
$$;

revoke all on function public.notify_report_comment() from public, anon, authenticated;

-- Admins who keep notify_severe_reports on get an urgent alert when a report is
-- submitted as, or re-rated to, Severe. The admin who made the change is skipped.
create or replace function public.notify_admins_severe_report()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.severity = 'Severe'
    and (tg_op = 'INSERT' or old.severity is distinct from 'Severe') then
    insert into public.notifications (recipient_id, report_id, title, body, type)
    select
      profiles.id,
      new.id,
      'Severe report',
      'Report ' || new.public_id || ' (' || new.title || ') was rated Severe.',
      'critical'
    from public.profiles
    where profiles.role = 'admin'
      and profiles.notify_severe_reports
      and profiles.id is distinct from (select auth.uid());
  end if;
  return new;
end;
$$;

revoke all on function public.notify_admins_severe_report() from public, anon, authenticated;

create trigger reports_notify_admins_severe
  after insert or update of severity on public.reports
  for each row execute function public.notify_admins_severe_report();
