// Admin Accounts page: list every account, and invite new accounts by email: DLSU-D
// addresses for students, faculty and staff, any address for FMO admins.
// An invite email (sent by Supabase through its SMTP settings) lets the person set their
// own password at /set-password, which also proves the address is real.
import express from 'express';
import { asyncHandler, getSupabaseAdmin, requireAdmin, requireUser, requireVerified } from './supabaseAdmin.js';

const AFFILIATIONS = ['student', 'faculty', 'staff'];
const DLSUD_EMAIL = /^[^\s@]+@dlsud\.edu\.ph$/;
const ANY_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Where the invite link sends people. Supabase only accepts addresses in its Redirect
// URLs list (Authentication → URL Configuration), otherwise it falls back to the Site URL.
function setPasswordUrl(req) {
  const origin = req.get('origin');
  const base = origin && /^https?:\/\/[^/]+$/.test(origin) ? origin : (process.env.SITE_URL || 'http://localhost:5173');
  return `${base}/set-password`;
}

async function listAllUsers(db) {
  const users = [];
  for (let page = 1; ; page += 1) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    users.push(...data.users);
    if (data.users.length < 200) return users;
  }
}

export const accountsRouter = express.Router();
accountsRouter.use(requireUser, requireVerified, requireAdmin);

accountsRouter.get('/', asyncHandler(async (req, res) => {
  const db = getSupabaseAdmin();
  const [users, profilesResult] = await Promise.all([
    listAllUsers(db),
    db.from('profiles').select('id, display_name, role, affiliation'),
  ]);
  if (profilesResult.error) throw profilesResult.error;
  const profiles = new Map(profilesResult.data.map((profile) => [profile.id, profile]));

  const accounts = users.map((account) => {
    const profile = profiles.get(account.id) || {};
    return {
      id: account.id,
      email: account.email,
      name: profile.display_name || '',
      role: profile.role || 'student',
      affiliation: profile.affiliation || 'student',
      // Invited people confirm their address by opening the invite link.
      status: account.email_confirmed_at ? 'active' : 'invited',
      invitedAt: account.invited_at || null,
      lastSignInAt: account.last_sign_in_at || null,
      hasAuthenticator: (account.factors || []).some((factor) => factor.factor_type === 'totp' && factor.status === 'verified'),
    };
  }).sort((a, b) => a.email.localeCompare(b.email));

  res.json({ accounts });
}));

accountsRouter.post('/', asyncHandler(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const name = String(req.body?.name || '').trim();
  const affiliation = AFFILIATIONS.includes(req.body?.affiliation) ? req.body.affiliation : 'student';
  const makeAdmin = req.body?.admin === true;

  if (makeAdmin ? !ANY_EMAIL.test(email) : !DLSUD_EMAIL.test(email)) {
    return res.status(400).json({
      error: makeAdmin ? 'Enter a valid email address.' : 'Use a DLSU-D email (ending in @dlsud.edu.ph). Only BFMO admins can use another email.',
    });
  }
  if (!name || name.length > 120) return res.status(400).json({ error: "Enter the person's full name." });

  const db = getSupabaseAdmin();
  // handle_new_user uses this row up: it lets the address through the DLSU-D-only rule and
  // creates the account as an admin (migration admin_any_email).
  if (makeAdmin) {
    const { error: allowError } = await db.from('admin_invites').upsert({ email });
    if (allowError) throw allowError;
  }
  const { error } = await db.auth.admin.inviteUserByEmail(email, {
    // handle_new_user copies these into the profile.
    data: { full_name: name, affiliation },
    redirectTo: setPasswordUrl(req),
  });
  if (error) {
    // No account was created, so the row must not wait around for a later one.
    if (makeAdmin) await db.from('admin_invites').delete().eq('email', email);
    const exists = /already been registered|already exists/i.test(error.message);
    return res.status(exists ? 409 : 400).json({ error: exists ? 'An account with this email already exists.' : error.message });
  }
  return res.status(201).json({ ok: true });
}));

// Sends the invite again to someone who hasn't opened it yet.
accountsRouter.post('/resend', asyncHandler(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const db = getSupabaseAdmin();
  const account = (await listAllUsers(db)).find((candidate) => candidate.email === email);
  if (!account) return res.status(404).json({ error: 'There is no account with this email.' });
  if (account.email_confirmed_at) return res.status(409).json({ error: 'This person has already accepted the invite.' });

  const { error } = await db.auth.admin.inviteUserByEmail(email, { redirectTo: setPasswordUrl(req) });
  if (error) return res.status(400).json({ error: error.message });
  return res.json({ ok: true });
}));

// For someone who lost the phone with their authenticator app: removes it, so they can
// sign in (and reset their password) with the emailed code, then set the app up again.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

accountsRouter.post('/remove-authenticator', asyncHandler(async (req, res) => {
  const userId = String(req.body?.userId || '');
  if (!UUID.test(userId)) return res.status(400).json({ error: 'Choose an account.' });

  const db = getSupabaseAdmin();
  const { data, error } = await db.auth.admin.mfa.listFactors({ userId });
  if (error) {
    const missing = error.status === 404 || /not found/i.test(error.message);
    return res.status(missing ? 404 : 400).json({ error: missing ? 'There is no account with this ID.' : error.message });
  }
  const factors = (data?.factors || []).filter((factor) => factor.factor_type === 'totp');
  if (!factors.length) return res.status(404).json({ error: 'This account has no authenticator app.' });

  for (const factor of factors) {
    const { error: deleteError } = await db.auth.admin.mfa.deleteFactor({ userId, id: factor.id });
    if (deleteError) throw deleteError;
  }
  console.info(`[accounts] ${new Date().toISOString()} admin ${req.authUser.id} removed the authenticator from ${userId}`);
  return res.json({ ok: true });
}));
