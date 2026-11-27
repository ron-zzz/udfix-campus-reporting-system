// Email codes for the second sign-in step. A code is tied to one sign-in session; once it
// is verified, the session is recorded in public.verified_sessions and the database
// (public.second_factor_ok()) starts showing that session the app's data.
import express from 'express';
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { asyncHandler, getSupabaseAdmin, requireUser } from './supabaseAdmin.js';
import { isMailConfigured, maskEmail, sendSignInCode } from './mailer.js';

const CODE_TTL_MS = 10 * 60 * 1000;
const RESEND_AFTER_MS = 60 * 1000;
const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_SESSIONS_PER_WINDOW = 5; // sign-in sessions asking for codes, per account
const MAX_ATTEMPTS = 5;
const VERIFIED_FOR_MS = 30 * 24 * 60 * 60 * 1000;

const hashCode = (sessionId, code) => createHash('sha256').update(`${sessionId}:${code}`).digest('hex');

export const twoFactorRouter = express.Router();

twoFactorRouter.post('/email/send', requireUser, asyncHandler(async (req, res) => {
  if (!isMailConfigured()) {
    return res.status(503).json({ error: 'Email codes are not set up on the server (SMTP_USER / SMTP_PASS).' });
  }
  const db = getSupabaseAdmin();
  const now = Date.now();

  const { data: current, error: currentError } = await db
    .from('second_factor_codes').select('sent_at').eq('session_id', req.sessionId).maybeSingle();
  if (currentError) throw currentError;
  if (current) {
    const waitMs = RESEND_AFTER_MS - (now - Date.parse(current.sent_at));
    if (waitMs > 0) {
      return res.status(429).json({ error: 'Wait a moment before asking for another code.', retryAfterSeconds: Math.ceil(waitMs / 1000) });
    }
  }

  const { count, error: countError } = await db
    .from('second_factor_codes')
    .select('session_id', { count: 'exact', head: true })
    .eq('user_id', req.authUser.id)
    .neq('session_id', req.sessionId)
    .gt('sent_at', new Date(now - RATE_WINDOW_MS).toISOString());
  if (countError) throw countError;
  if ((count || 0) >= MAX_SESSIONS_PER_WINDOW) {
    return res.status(429).json({ error: 'Too many codes were requested. Try again in 15 minutes.' });
  }

  // Old, expired codes are no longer needed for rate limiting.
  await db.from('second_factor_codes').delete().lt('sent_at', new Date(now - RATE_WINDOW_MS).toISOString());

  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const { error: saveError } = await db.from('second_factor_codes').upsert({
    session_id: req.sessionId,
    user_id: req.authUser.id,
    code_hash: hashCode(req.sessionId, code),
    expires_at: new Date(now + CODE_TTL_MS).toISOString(),
    // attempts is not reset here: resending must not give a password-only attacker fresh guesses.
    sent_at: new Date(now).toISOString(),
  });
  if (saveError) throw saveError;

  try {
    await sendSignInCode(req.authUser.email, code);
  } catch (error) {
    console.error('Could not email a sign-in code:', error.message);
    // Let the user ask again right away instead of waiting out the resend delay.
    await db.from('second_factor_codes').delete().eq('session_id', req.sessionId);
    return res.status(502).json({ error: 'The code could not be emailed. Try again in a moment.' });
  }

  return res.json({ ok: true, sentTo: maskEmail(req.authUser.email), resendAfterSeconds: RESEND_AFTER_MS / 1000 });
}));

twoFactorRouter.post('/email/verify', requireUser, asyncHandler(async (req, res) => {
  const code = String(req.body?.code || '').replace(/\D/g, '');
  if (code.length !== 6) return res.status(400).json({ error: 'Enter the 6-digit code.' });

  const db = getSupabaseAdmin();
  const { data: row, error } = await db
    .from('second_factor_codes').select('*').eq('session_id', req.sessionId).maybeSingle();
  if (error) throw error;
  if (!row || row.user_id !== req.authUser.id) {
    return res.status(400).json({ error: 'There is no code for this sign-in. Ask for a new one.' });
  }
  if (Date.parse(row.expires_at) < Date.now()) {
    return res.status(400).json({ error: 'This code has expired. Ask for a new one.' });
  }
  if (row.attempts >= MAX_ATTEMPTS) {
    return res.status(429).json({ error: 'Too many wrong codes. Sign out and sign in again.' });
  }

  // Count the guess atomically before comparing, so parallel requests can't all get one.
  const { data: attempt, error: attemptError } = await db.rpc('second_factor_bump_attempt', {
    p_session_id: req.sessionId, p_max: MAX_ATTEMPTS,
  });
  if (attemptError) throw attemptError;
  if (attempt === null) return res.status(429).json({ error: 'Too many wrong codes. Sign out and sign in again.' });

  const matches = timingSafeEqual(Buffer.from(row.code_hash, 'hex'), Buffer.from(hashCode(req.sessionId, code), 'hex'));
  if (!matches) {
    return res.status(400).json({ error: 'That code is not right. Check the latest email and try again.' });
  }

  const { error: verifyError } = await db.from('verified_sessions').upsert({
    session_id: req.sessionId,
    user_id: req.authUser.id,
    method: 'email',
    verified_at: new Date().toISOString(),
  });
  if (verifyError) throw verifyError;
  await db.from('second_factor_codes').delete().eq('session_id', req.sessionId);
  await db.from('verified_sessions').delete().lt('verified_at', new Date(Date.now() - VERIFIED_FOR_MS).toISOString());

  return res.json({ ok: true });
}));
