-- Second sign-in step: after the password, a session must also be confirmed with either
-- an authenticator app (Supabase MFA, which makes the session `aal2`) or a 6-digit code
-- emailed to the account's DLSU-D inbox (checked by the API, which records the session in
-- verified_sessions). Until then the database hides all app data from that session, so
-- the step can't be skipped by calling the API directly. Receiving the code also proves
-- the @dlsud.edu.ph address is real.

-- Codes and verified sessions are only touched by the API with the service role key.
create table public.second_factor_codes (
  session_id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0,
  sent_at timestamptz not null default now()
);
create index second_factor_codes_user_sent_idx on public.second_factor_codes (user_id, sent_at);

create table public.verified_sessions (
  session_id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  method text not null check (method in ('email')),
  verified_at timestamptz not null default now()
);
create index verified_sessions_user_idx on public.verified_sessions (user_id);

alter table public.second_factor_codes enable row level security;
alter table public.verified_sessions enable row level security;
revoke all on public.second_factor_codes from anon, authenticated;
revoke all on public.verified_sessions from anon, authenticated;

-- True once the current session has passed the second step: aal2 (authenticator app), or
-- an email code verified for this session in the last 30 days (a device re-checks monthly).
create or replace function public.second_factor_ok()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2'
    or exists (
      select 1
      from public.verified_sessions v
      where v.session_id = nullif((select auth.jwt() ->> 'session_id'), '')::uuid
        and v.user_id = (select auth.uid())
        and v.verified_at > now() - interval '30 days'
    );
$$;

revoke all on function public.second_factor_ok() from public, anon;
grant execute on function public.second_factor_ok() to authenticated;

-- Restrictive policies are ANDed with the existing (permissive) ones: who can see what is
-- unchanged, but nothing is visible to a session that hasn't passed the second step.
create policy "Second sign-in step required" on public.profiles
  as restrictive for all to authenticated
  using ((select public.second_factor_ok())) with check ((select public.second_factor_ok()));
create policy "Second sign-in step required" on public.reports
  as restrictive for all to authenticated
  using ((select public.second_factor_ok())) with check ((select public.second_factor_ok()));
create policy "Second sign-in step required" on public.report_comments
  as restrictive for all to authenticated
  using ((select public.second_factor_ok())) with check ((select public.second_factor_ok()));
create policy "Second sign-in step required" on public.report_events
  as restrictive for all to authenticated
  using ((select public.second_factor_ok())) with check ((select public.second_factor_ok()));
create policy "Second sign-in step required" on public.report_images
  as restrictive for all to authenticated
  using ((select public.second_factor_ok())) with check ((select public.second_factor_ok()));
create policy "Second sign-in step required" on public.notifications
  as restrictive for all to authenticated
  using ((select public.second_factor_ok())) with check ((select public.second_factor_ok()));
create policy "Second sign-in step required for report evidence" on storage.objects
  as restrictive for all to authenticated
  using (bucket_id <> 'report-evidence' or (select public.second_factor_ok()))
  with check (bucket_id <> 'report-evidence' or (select public.second_factor_ok()));

-- The functions the app calls directly run with their owner's rights and skip the policies
-- above, so each checks the second step itself. Bodies are otherwise unchanged.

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
  if not (select public.second_factor_ok()) then
    raise exception 'Finish the second sign-in step first.' using errcode = '42501';
  end if;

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
  if not (select public.second_factor_ok()) then
    raise exception 'Finish the second sign-in step first.' using errcode = '42501';
  end if;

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

create or replace function public.confirm_own_affiliation(p_affiliation text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.second_factor_ok()) then
    raise exception 'Finish the second sign-in step first.' using errcode = '42501';
  end if;

  if p_affiliation is null or p_affiliation not in ('student', 'faculty', 'staff') then
    raise exception 'Affiliation must be student, faculty or staff.';
  end if;

  update public.profiles
  set affiliation = p_affiliation,
      affiliation_confirmed = true
  where id = (select auth.uid())
    and role = 'student'
    and not affiliation_confirmed;

  if not found then
    raise exception 'This account''s label is already set.';
  end if;
end;
$$;

-- The two lookups simply find nothing before the second step.
create or replace function public.check_report_duplicate(
  p_title text, p_description text, p_building text, p_zone text, p_floor text, p_room text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and (select public.second_factor_ok())
    and exists (
      select 1
      from public.reports as existing
      where lower(trim(existing.building)) = lower(trim(coalesce(p_building, '')))
        and lower(trim(coalesce(existing.zone, ''))) = lower(trim(coalesce(p_zone, '')))
        and lower(trim(coalesce(existing.floor, ''))) = lower(trim(coalesce(p_floor, '')))
        and lower(trim(coalesce(existing.room, ''))) = lower(trim(coalesce(p_room, '')))
        and extensions.similarity(
          lower(existing.title || ' ' || existing.description),
          lower(coalesce(p_title, '') || ' ' || coalesce(p_description, ''))
        ) >= 0.3
    );
$$;

create or replace function public.find_reused_report_photos(p_hashes text[])
returns integer[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(candidate.photo_index::integer order by candidate.photo_index), '{}'::integer[])
  from unnest(coalesce(p_hashes, '{}'::text[])) with ordinality as candidate(photo_hash, photo_index)
  where (select auth.uid()) is not null
    and (select public.second_factor_ok())
    and candidate.photo_hash ~ '^[0-9a-f]{16}$'
    and exists (
      select 1
      from public.report_images as image
      join public.reports as report on report.id = image.report_id
      where image.uploaded_by = report.owner_id
        and image.perceptual_hash is not null
        and bit_count(
          ('x' || image.perceptual_hash)::bit(64) # ('x' || candidate.photo_hash)::bit(64)
        ) <= 6
    );
$$;
