-- Sign in with the email and the code from an authenticator app, no password (Login page →
-- "Use my authenticator app instead", server/codeSignIn.js).

-- Wrong authenticator codes per email address, for rate limiting (5 per 15 minutes). Keyed
-- by the address typed in, so addresses without an account (or without an app) are limited
-- the same way. Only the API touches it (service role).
create table public.authenticator_sign_in_failures (
  email text not null,
  failed_at timestamptz not null default now()
);
create index authenticator_sign_in_failures_email_failed_idx
  on public.authenticator_sign_in_failures (email, failed_at);

alter table public.authenticator_sign_in_failures enable row level security;
revoke all on public.authenticator_sign_in_failures from anon, authenticated;
