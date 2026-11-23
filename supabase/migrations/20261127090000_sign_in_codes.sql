-- Sign in with an emailed code instead of the password (Login page → "Email me a sign-in
-- code instead"). The API emails the code (server/codeSignIn.js); Supabase checks it.

-- Code requests per email address, for rate limiting. Keyed by the address typed in, not
-- the account, so an address without an account is limited the same way (the responses
-- don't reveal which addresses have accounts). Only the API touches it (service role).
create table public.sign_in_code_requests (
  email text not null,
  sent_at timestamptz not null default now()
);
create index sign_in_code_requests_email_sent_idx on public.sign_in_code_requests (email, sent_at);

alter table public.sign_in_code_requests enable row level security;
revoke all on public.sign_in_code_requests from anon, authenticated;

-- Looks up an account by email for the API, before it creates a code. Invited people who
-- haven't opened their invite yet (not confirmed) get no code: creating one would replace
-- their invite link.
create or replace function public.sign_in_code_account(p_email text)
returns table (user_id uuid, confirmed boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select u.id, u.email_confirmed_at is not null
  from auth.users u
  where lower(u.email) = lower(trim(p_email))
  limit 1;
$$;

revoke all on function public.sign_in_code_account(text) from public, anon, authenticated;
grant execute on function public.sign_in_code_account(text) to service_role;
