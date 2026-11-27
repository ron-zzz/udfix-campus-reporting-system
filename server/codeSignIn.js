// Signing in without the password (Login page).
//
// With a code emailed to the DLSU-D inbox (the "Email code" tab):
// 1. /send: Supabase creates the one-time code (admin.generateLink, which sends nothing)
//    and this API emails it through the same SMTP as the second-step codes.
// 2. The browser checks the code with Supabase (auth.verifyOtp), which signs it in.
// 3. /complete: the code counts as the second step too, so the session is recorded in
//    public.verified_sessions and the person is fully signed in.
//
// With the code from an authenticator app (the "Authenticator" tab):
// /authenticator. Supabase only checks an app code for a signed-in session, so this opens
// one on the server (with a one-time code it creates itself) and hands it to the browser
// only if the app code is right; otherwise that session is signed out at once.
import express from 'express';
import {
  asyncHandler, createThrowawayClient, getSupabaseAdmin, requireUser, usedEmailCodeToSignIn,
} from './supabaseAdmin.js';
import { isMailConfigured, maskEmail, sendLoginCode } from './mailer.js';
import { createLimiter, overFailureCap } from './rateLimit.js';

const RESEND_AFTER_MS = 60 * 1000;
const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_CODES_PER_WINDOW = 5; // per email address
const MAX_APP_FAILURES = 5; // wrong authenticator codes per email address, per window
// Any address: DLSU-D for most accounts, any domain for FMO admins (the database decides
// which accounts can exist, and unknown addresses get the same answer as known ones).
const VALID_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// shortcut: in-memory, per-instance on Vercel; move to Supabase/Redis if abused
const sendPerIp = createLimiter(20, 60 * 60 * 1000); // code requests per IP per hour
const sendGlobal = createLimiter(150, 60 * 60 * 1000); // emails actually sent per hour (Gmail allows ~500/day)
const appPerIp = createLimiter(30, RATE_WINDOW_MS); // authenticator attempts per IP (campus NAT shares IPs)
const TOO_MANY = { error: 'Too many requests. Try again later.' };
const WRONG_APP_CODE = 'That code is not right. Check your authenticator app and try again.';

export const codeSignInRouter = express.Router();

// Answers the same way whether or not the address has an account, so this can't be used
// to find out who has one. Only confirmed accounts get an email: invited people who haven't
// opened their invite yet use the invite link (a code would replace it).
codeSignInRouter.post('/send', asyncHandler(async (req, res) => {
  const db = getSupabaseAdmin();
  if (!isMailConfigured() || !db) {
    return res.status(503).json({ error: 'Sign-in codes are not set up on the server (SMTP_USER, SMTP_PASS, SUPABASE_SERVICE_ROLE_KEY).' });
  }
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!VALID_EMAIL.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });

  const ip = sendPerIp.take(req.ip);
  if (!ip.ok) return res.status(429).json({ ...TOO_MANY, retryAfterSeconds: ip.retryAfterSeconds });

  const now = Date.now();
  const { data: recent, error: recentError } = await db
    .from('sign_in_code_requests')
    .select('sent_at')
    .eq('email', email)
    .gt('sent_at', new Date(now - RATE_WINDOW_MS).toISOString())
    .order('sent_at', { ascending: false });
  if (recentError) throw recentError;

  const sinceLast = recent.length ? now - Date.parse(recent[0].sent_at) : Infinity;
  if (sinceLast < RESEND_AFTER_MS) {
    return res.status(429).json({
      error: 'Wait a moment before asking for another code.',
      retryAfterSeconds: Math.ceil((RESEND_AFTER_MS - sinceLast) / 1000),
    });
  }
  if (recent.length >= MAX_CODES_PER_WINDOW) {
    const oldest = Date.parse(recent[recent.length - 1].sent_at);
    return res.status(429).json({
      error: 'Too many codes were requested. Try again in 15 minutes.',
      retryAfterSeconds: Math.max(1, Math.ceil((oldest + RATE_WINDOW_MS - now) / 1000)),
    });
  }

  // Old requests are no longer needed for rate limiting.
  await db.from('sign_in_code_requests').delete().lt('sent_at', new Date(now - RATE_WINDOW_MS).toISOString());

  const sentAt = new Date(now).toISOString();
  const { error: saveError } = await db.from('sign_in_code_requests').insert({ email, sent_at: sentAt });
  if (saveError) throw saveError;
  const forgetRequest = () => db.from('sign_in_code_requests').delete().eq('email', email).eq('sent_at', sentAt);

  const { data: accounts, error: lookupError } = await db.rpc('sign_in_code_account', { p_email: email });
  if (lookupError) throw lookupError;

  if (accounts?.[0]?.confirmed) {
    if (!sendGlobal.take('all').ok) {
      await forgetRequest();
      return res.status(429).json(TOO_MANY);
    }
    try {
      const { data, error } = await db.auth.admin.generateLink({ type: 'magiclink', email });
      if (error) throw error;
      const code = data?.properties?.email_otp;
      if (!code) throw new Error('Supabase did not return a code.');
      await sendLoginCode(email, code);
    } catch (error) {
      console.error('Could not email a code for signing in:', error.message);
      // Let the person ask again right away instead of waiting out the resend delay.
      await forgetRequest();
      return res.status(502).json({ error: 'The code could not be emailed. Try again in a moment.' });
    }
  }

  return res.json({ ok: true, sentTo: maskEmail(email), resendAfterSeconds: RESEND_AFTER_MS / 1000 });
}));

// Called right after the browser's verifyOtp: marks the session as past the second step,
// with or without an authenticator app on the account.
codeSignInRouter.post('/complete', requireUser, asyncHandler(async (req, res) => {
  if (!usedEmailCodeToSignIn(req)) {
    return res.status(403).json({ error: 'This sign-in did not use an emailed code.' });
  }
  if (req.aal === 'aal2') return res.json({ ok: true });

  const { error } = await getSupabaseAdmin().from('verified_sessions').upsert({
    session_id: req.sessionId,
    user_id: req.authUser.id,
    method: 'email',
    verified_at: new Date().toISOString(),
  });
  if (error) throw error;
  return res.json({ ok: true });
}));

// Email + authenticator app code, no password. Returns the new session's tokens for the
// browser (auth.setSession). The session is aal2, so it's past the second step. A wrong
// code, an unknown address and an account without an app all get the same answer.
codeSignInRouter.post('/authenticator', asyncHandler(async (req, res) => {
  const db = getSupabaseAdmin();
  if (!db) return res.status(503).json({ error: 'Account features are not set up on the server (SUPABASE_SERVICE_ROLE_KEY).' });
  const email = String(req.body?.email || '').trim().toLowerCase();
  const code = String(req.body?.code || '').replace(/\D/g, '');
  if (!VALID_EMAIL.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (code.length !== 6) return res.status(400).json({ error: 'Enter the 6-digit code.' });

  const ipCheck = appPerIp.take(req.ip);
  if (!ipCheck.ok) return res.status(429).json({ ...TOO_MANY, retryAfterSeconds: ipCheck.retryAfterSeconds });

  // Record this attempt as a failure BEFORE the slow checks, then count: parallel requests
  // each add a row first, so only MAX_APP_FAILURES of them get past. Success clears the rows.
  const now = Date.now();
  const windowStart = new Date(now - RATE_WINDOW_MS).toISOString();
  const { error: recordError } = await db.from('authenticator_sign_in_failures').insert({ email });
  if (recordError) throw recordError;
  const { data: failures, error: failuresError } = await db
    .from('authenticator_sign_in_failures')
    .select('failed_at')
    .eq('email', email)
    .gt('failed_at', windowStart)
    .order('failed_at', { ascending: true });
  if (failuresError) throw failuresError;
  if (overFailureCap(failures.length, MAX_APP_FAILURES)) {
    return res.status(429).json({
      error: 'Too many wrong codes. Try again in 15 minutes, or sign in another way.',
      retryAfterSeconds: Math.max(1, Math.ceil((Date.parse(failures[0].failed_at) + RATE_WINDOW_MS - now) / 1000)),
    });
  }
  // Old failures are no longer needed for rate limiting.
  await db.from('authenticator_sign_in_failures').delete().lt('failed_at', windowStart);

  // The attempt is already recorded above.
  const refuse = () => res.status(400).json({ error: WRONG_APP_CODE });

  // Unknown and not-yet-accepted (invited) accounts have no authenticator app.
  const { data: accounts, error: lookupError } = await db.rpc('sign_in_code_account', { p_email: email });
  if (lookupError) throw lookupError;
  const account = accounts?.[0];
  if (!account?.confirmed) return refuse();

  const { data: factorList, error: factorsError } = await db.auth.admin.mfa.listFactors({ userId: account.user_id });
  if (factorsError) throw factorsError;
  const factor = (factorList?.factors || []).find((item) => item.factor_type === 'totp' && item.status === 'verified');
  if (!factor) return refuse();

  // Opens a session with a one-time code that never leaves the server.
  const { data: link, error: linkError } = await db.auth.admin.generateLink({ type: 'magiclink', email });
  if (linkError) throw linkError;
  const session = createThrowawayClient();
  const { error: otpError } = await session.auth.verifyOtp({ email, token: link.properties.email_otp, type: 'email' });
  if (otpError) throw otpError;

  const { error: appError } = await session.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
  if (appError) {
    await session.auth.signOut({ scope: 'local' }).catch(() => {});
    if (appError.status === 429) {
      return res.status(429).json({ error: 'Too many sign-in attempts right now. Wait a minute and try again.' });
    }
    return refuse();
  }

  const { data: current, error: sessionError } = await session.auth.getSession();
  if (sessionError || !current.session) throw sessionError || new Error('Supabase did not return a session.');
  await db.from('authenticator_sign_in_failures').delete().eq('email', email);
  return res.json({ ok: true, access_token: current.session.access_token, refresh_token: current.session.refresh_token });
}));
