// Server-side Supabase access for the account features (second sign-in step, Accounts
// page). Uses the service role key, which bypasses row-level security, so it must only
// ever live on the server (SUPABASE_SERVICE_ROLE_KEY, never a VITE_ variable).
//
// Environment variables are read lazily: server.js loads .env after these modules are
// imported.
import { createClient } from '@supabase/supabase-js';

let client;

export function getSupabaseAdmin() {
  if (client) return client;
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  client = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

// Express 4 doesn't catch errors from async handlers; this passes them to the error handler.
export const asyncHandler = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

function readJwtPayload(token) {
  const payload = token.split('.')[1] || '';
  return JSON.parse(Buffer.from(payload.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
}

const VERIFIED_FOR_MS = 30 * 24 * 60 * 60 * 1000; // matches public.second_factor_ok()

// Checks the caller's Supabase access token (Authorization: Bearer …) with Supabase Auth,
// then reads its session id and assurance level (aal1 / aal2) from the verified token.
export const requireUser = asyncHandler(async (req, res, next) => {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return res.status(503).json({ error: 'Account features are not set up on the server (SUPABASE_SERVICE_ROLE_KEY).' });
  }
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return res.status(401).json({ error: 'Sign in first.' });

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) return res.status(401).json({ error: 'Your session has expired. Sign in again.' });

  let claims;
  try {
    claims = readJwtPayload(token);
  } catch {
    return res.status(401).json({ error: 'Your session has expired. Sign in again.' });
  }
  if (!claims.session_id) return res.status(401).json({ error: 'Your session has expired. Sign in again.' });

  req.authUser = data.user;
  req.sessionId = claims.session_id;
  req.aal = claims.aal;
  return next();
});

// Same rule as public.second_factor_ok(): authenticator app (aal2) or an email code
// verified for this session in the last 30 days.
export async function isSessionVerified(req) {
  if (req.aal === 'aal2') return true;
  const { data, error } = await getSupabaseAdmin()
    .from('verified_sessions')
    .select('session_id')
    .eq('session_id', req.sessionId)
    .eq('user_id', req.authUser.id)
    .gt('verified_at', new Date(Date.now() - VERIFIED_FOR_MS).toISOString())
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

export const requireVerified = asyncHandler(async (req, res, next) => {
  if (!(await isSessionVerified(req))) {
    return res.status(403).json({ error: 'Finish the second sign-in step first.' });
  }
  return next();
});

export const requireAdmin = asyncHandler(async (req, res, next) => {
  const { data, error } = await getSupabaseAdmin()
    .from('profiles')
    .select('role')
    .eq('id', req.authUser.id)
    .maybeSingle();
  if (error) throw error;
  if (data?.role !== 'admin') return res.status(403).json({ error: 'Only administrators can do this.' });
  return next();
});
