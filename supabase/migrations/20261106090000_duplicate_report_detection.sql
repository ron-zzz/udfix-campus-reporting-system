create schema if not exists extensions;

do $$
declare
  extension_schema text;
begin
  select namespace.nspname
  into extension_schema
  from pg_catalog.pg_extension as installed
  join pg_catalog.pg_namespace as namespace on namespace.oid = installed.extnamespace
  where installed.extname = 'pg_trgm';

  if extension_schema is null then
    execute 'create extension pg_trgm with schema extensions';
  elsif extension_schema <> 'extensions' then
    execute 'alter extension pg_trgm set schema extensions';
  end if;
end;
$$;

create index if not exists reports_duplicate_location_idx
  on public.reports (building, zone, floor, room);

create or replace function public.check_report_duplicate(
  p_title text,
  p_description text,
  p_building text,
  p_zone text,
  p_floor text,
  p_room text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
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

revoke all on function public.check_report_duplicate(text, text, text, text, text, text)
  from public, anon;
grant execute on function public.check_report_duplicate(text, text, text, text, text, text)
  to authenticated;
