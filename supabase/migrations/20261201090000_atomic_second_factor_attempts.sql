-- Counts one guess against a second-step email code in a single UPDATE, so parallel
-- requests can't all read the same attempts value (server/twoFactor.js). Returns the new
-- count, or null when the session has no code or has used all its attempts.
create or replace function public.second_factor_bump_attempt(p_session_id uuid, p_max integer)
returns integer
language sql
security definer
set search_path = ''
as $$
  update public.second_factor_codes
  set attempts = attempts + 1
  where session_id = p_session_id and attempts < p_max
  returning attempts;
$$;

revoke all on function public.second_factor_bump_attempt(uuid, integer) from public, anon, authenticated;
grant execute on function public.second_factor_bump_attempt(uuid, integer) to service_role;
