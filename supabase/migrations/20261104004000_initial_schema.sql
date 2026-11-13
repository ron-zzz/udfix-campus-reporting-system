create extension if not exists pgcrypto;

create sequence if not exists public.report_public_id_seq;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  role text not null default 'student'
    check (role in ('student', 'facilities', 'admin')),
  created_at timestamptz not null default now()
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  public_id text not null unique default (
    'SS-' || to_char(now(), 'YYYY') || '-' ||
    lpad(nextval('public.report_public_id_seq')::text, 6, '0')
  ),
  owner_id uuid not null references auth.users (id),
  title text not null check (length(trim(title)) between 1 and 200),
  description text not null check (length(trim(description)) between 1 and 10000),
  category text not null,
  building text not null,
  zone text,
  floor text,
  room text,
  location_details text,
  severity text not null default 'Moderate'
    check (severity in ('Severe', 'Moderate', 'Mild')),
  status text not null default 'Submitted'
    check (status in ('Submitted', 'Under Review', 'In Progress', 'Resolved')),
  department text,
  anonymous boolean not null default false,
  language text not null default 'en',
  reporter_name text,
  ai_confidence integer check (ai_confidence between 0 and 100),
  is_duplicate boolean not null default false,
  is_anomaly boolean not null default false,
  duplicate_of text,
  ai_assessment jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index reports_owner_created_at_idx on public.reports (owner_id, created_at desc);
create index reports_status_created_at_idx on public.reports (status, created_at desc);

create table public.report_comments (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  author_id uuid not null references auth.users (id),
  content text not null check (length(trim(content)) between 1 and 5000),
  created_at timestamptz not null default now()
);

create index report_comments_report_created_at_idx
  on public.report_comments (report_id, created_at);

create table public.report_events (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  from_status text,
  to_status text not null
    check (to_status in ('Submitted', 'Under Review', 'In Progress', 'Resolved')),
  actor_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index report_events_report_created_at_idx
  on public.report_events (report_id, created_at);

create or replace function public.current_app_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role
  from public.profiles
  where id = (select auth.uid())
$$;

revoke all on function public.current_app_role() from public, anon;
grant execute on function public.current_app_role() to authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(split_part(coalesce(new.email, new.phone, ''), '@', 1), ''),
      'User'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.record_report_status_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.report_events (report_id, to_status, actor_id)
    values (new.id, new.status, new.owner_id);
  elsif new.status is distinct from old.status then
    insert into public.report_events (report_id, from_status, to_status, actor_id)
    values (new.id, old.status, new.status, (select auth.uid()));
  end if;
  return new;
end;
$$;

revoke all on function public.record_report_status_event() from public, anon, authenticated;

create trigger reports_record_status_event
  after insert or update of status on public.reports
  for each row execute function public.record_report_status_event();

create or replace function public.set_report_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_report_updated_at() from public, anon, authenticated;

create trigger reports_set_updated_at
  before update on public.reports
  for each row execute function public.set_report_updated_at();

alter table public.profiles enable row level security;
alter table public.reports enable row level security;
alter table public.report_comments enable row level security;
alter table public.report_events enable row level security;

create policy "Users can view their own profile and admins can view all profiles"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.current_app_role()) = 'admin');

create policy "Users can view their reports and staff can view all reports"
  on public.reports for select to authenticated
  using (
    owner_id = (select auth.uid())
    or (select public.current_app_role()) in ('facilities', 'admin')
  );

create policy "Users can submit reports for themselves"
  on public.reports for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "Staff can update reports"
  on public.reports for update to authenticated
  using ((select public.current_app_role()) in ('facilities', 'admin'))
  with check ((select public.current_app_role()) in ('facilities', 'admin'));

create policy "Users can view comments on reports they can view"
  on public.report_comments for select to authenticated
  using (
    exists (
      select 1 from public.reports
      where reports.id = report_comments.report_id
    )
  );

create policy "Report owners and staff can add comments"
  on public.report_comments for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and exists (
      select 1 from public.reports
      where reports.id = report_comments.report_id
    )
  );

create policy "Users can view events on reports they can view"
  on public.report_events for select to authenticated
  using (
    exists (
      select 1 from public.reports
      where reports.id = report_events.report_id
    )
  );

revoke all on public.profiles, public.reports, public.report_comments, public.report_events
  from anon, authenticated;

grant select on public.profiles to authenticated;
grant select, update on public.reports to authenticated;
grant insert (
  owner_id, title, description, category, building, zone, floor, room,
  location_details, severity, anonymous, language, reporter_name
) on public.reports to authenticated;
grant select on public.report_comments to authenticated;
grant insert (report_id, author_id, content) on public.report_comments to authenticated;
grant select on public.report_events to authenticated;
grant usage, select on sequence public.report_public_id_seq to authenticated;
