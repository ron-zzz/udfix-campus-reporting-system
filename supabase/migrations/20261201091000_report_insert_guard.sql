-- Students insert their own reports straight through the API, including the AI fields.
-- This trigger limits what that can be abused for: oversized ai_assessment junk, and
-- reporter_name set to someone else's name. For non-admin callers:
--   * ai_assessment must be under 20 kB
--   * reporter_name is forced to the caller's own profile name (null stays null, which is
--     how anonymous reports are saved)
-- needs_review / ai_confidence / duplicate_of / is_duplicate are NOT reset: the app
-- computes them in the browser (ReportsContext.jsx) and sends them on insert, so
-- resetting would break the normal flow. Writing them server-side is a larger change.
create or replace function public.guard_report_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
begin
  if caller is null
    or exists (select 1 from public.profiles where id = caller and role = 'admin') then
    return new;
  end if;

  if new.ai_assessment is not null and octet_length(new.ai_assessment::text) >= 20000 then
    raise exception 'ai_assessment is too large' using errcode = '22023';
  end if;

  if new.reporter_name is not null then
    new.reporter_name := coalesce(
      nullif((select display_name from public.profiles where id = caller), ''),
      (select email from auth.users where id = caller)
    );
  end if;
  return new;
end;
$$;

revoke all on function public.guard_report_insert() from public, anon, authenticated;

create trigger reports_guard_insert
  before insert on public.reports
  for each row execute function public.guard_report_insert();
