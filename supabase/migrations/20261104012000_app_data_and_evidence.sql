alter table public.report_comments
  add column author_name text not null default 'User';

create or replace function public.set_comment_author_name()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select display_name
  into new.author_name
  from public.profiles
  where id = new.author_id;

  if new.author_name is null or new.author_name = '' then
    new.author_name := 'User';
  end if;

  return new;
end;
$$;

revoke all on function public.set_comment_author_name() from public, anon, authenticated;

create trigger report_comments_set_author_name
  before insert on public.report_comments
  for each row execute function public.set_comment_author_name();

create table public.report_images (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  uploaded_by uuid not null references auth.users (id),
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png')),
  size_bytes integer not null check (size_bytes between 1 and 5242880),
  created_at timestamptz not null default now()
);

create index report_images_report_id_idx on public.report_images (report_id);
alter table public.report_images enable row level security;

create policy "Users can view evidence for reports they can view"
  on public.report_images for select to authenticated
  using (
    exists (
      select 1 from public.reports
      where reports.id = report_images.report_id
    )
  );

create policy "Owners and staff can attach evidence to reports they can view"
  on public.report_images for insert to authenticated
  with check (
    uploaded_by = (select auth.uid())
    and exists (
      select 1 from public.reports
      where reports.id = report_images.report_id
        and report_images.storage_path like reports.id::text || '/%'
    )
  );

revoke all on public.report_images from anon, authenticated;
grant select on public.report_images to authenticated;
grant insert (report_id, uploaded_by, storage_path, file_name, mime_type, size_bytes)
  on public.report_images to authenticated;

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users (id) on delete cascade,
  report_id uuid references public.reports (id) on delete cascade,
  title text not null,
  body text not null,
  type text not null default 'info'
    check (type in ('info', 'critical', 'success', 'warning')),
  author_name text not null default 'System',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_recipient_created_at_idx
  on public.notifications (recipient_id, created_at desc);
alter table public.notifications enable row level security;

create policy "Users can view their own notifications"
  on public.notifications for select to authenticated
  using (recipient_id = (select auth.uid()));

create policy "Users can mark their own notifications as read"
  on public.notifications for update to authenticated
  using (recipient_id = (select auth.uid()))
  with check (recipient_id = (select auth.uid()));

revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

create or replace function public.notify_report_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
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

create trigger reports_notify_status_change
  after insert or update of status on public.reports
  for each row execute function public.notify_report_status_change();

create or replace function public.notify_report_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  report_owner uuid;
  report_public_id text;
begin
  select owner_id, public_id
  into report_owner, report_public_id
  from public.reports
  where id = new.report_id;

  if report_owner is not null and report_owner <> new.author_id then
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

create trigger report_comments_notify_owner
  after insert on public.report_comments
  for each row execute function public.notify_report_comment();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'report-evidence',
  'report-evidence',
  false,
  5242880,
  array['image/jpeg', 'image/png']
)
on conflict (id) do update
set public = false,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png'];

create policy "Users can upload evidence for reports they can view"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'report-evidence'
    and exists (
      select 1 from public.reports
      where reports.id::text = (storage.foldername(name))[1]
    )
  );

create policy "Users can view evidence for reports they can view"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'report-evidence'
    and exists (
      select 1 from public.reports
      where reports.id::text = (storage.foldername(name))[1]
    )
  );

create policy "Users can delete evidence for reports they can view"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'report-evidence'
    and exists (
      select 1 from public.reports
      where reports.id::text = (storage.foldername(name))[1]
    )
  );

grant insert (
  department, ai_confidence, is_duplicate, is_anomaly, duplicate_of, ai_assessment
) on public.reports to authenticated;
