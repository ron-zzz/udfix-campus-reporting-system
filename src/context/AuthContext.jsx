import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createIsolatedClient, isSupabaseConfigured, setRememberMe, supabase } from '../lib/supabase';

const AuthContext = createContext(null);
const NOT_CONFIGURED = { ok: false, error: 'Supabase is not configured. Add its URL and publishable key to .env.local.' };

// Notification preference keys used by the app, mapped to their profiles columns.
const NOTIFICATION_PREF_COLUMNS = {
  statusUpdates: 'notify_status_updates',
  comments: 'notify_comments',
  severeReports: 'notify_severe_reports',
};

// A missing column (migration not applied yet) counts as on, matching the database default.
function readNotificationPrefs(profile) {
  return Object.fromEntries(
    Object.entries(NOTIFICATION_PREF_COLUMNS).map(([key, column]) => [key, profile[column] !== false]),
  );
}

function initialsFor(name) {
  return (name || 'User')
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

// The user's authenticator-app (TOTP) factor, if they finished setting one up.
async function findTotpFactor() {
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) throw error;
  return data?.totp?.find((factor) => factor.status === 'verified') || null;
}

// Signing in takes two steps: the password, then either a code emailed to the DLSU-D
// inbox or a code from an authenticator app. Until the second step is done the database
// shows the session nothing (public.second_factor_ok()), so `user` (the profile) stays
// empty and `secondFactor` says what's pending; `authUser` is the signed-in session.
export function AuthProvider({ children }) {
  const [authUser, setAuthUser] = useState(null);
  const [user, setUser] = useState(null);
  const [secondFactor, setSecondFactor] = useState(null); // { email, totpFactorId } while pending
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const requestIdRef = useRef(0);
  const latestRequestRef = useRef(null); // the newest applySession call's promise
  const lastAuthEventRef = useRef(null); // for the warning in finishSignIn
  const mountedRef = useRef(true);

  const loadProfile = useCallback(async (signedInUser) => {
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', signedInUser.id)
      .single();

    if (error) throw error;

    const name = profile.display_name || signedInUser.user_metadata?.full_name || signedInUser.email || 'User';
    return {
      id: signedInUser.id,
      email: signedInUser.email,
      name,
      role: profile.role,
      // Display label only (student, faculty or staff); access comes from role.
      affiliation: profile.affiliation || 'student',
      initials: initialsFor(name),
      notificationPrefs: readNotificationPrefs(profile),
    };
  }, []);

  // Works out where a session stands: signed out, waiting for the second step, or signed in.
  const resolveSession = useCallback(async (signedInUser) => {
    if (!signedInUser) return { authUser: null, user: null, secondFactor: null };
    const { data: verified, error } = await supabase.rpc('second_factor_ok');
    if (error) throw error;
    if (!verified) {
      const totp = await findTotpFactor();
      return { authUser: signedInUser, user: null, secondFactor: { email: signedInUser.email, totpFactorId: totp?.id || null } };
    }
    return { authUser: signedInUser, user: await loadProfile(signedInUser), secondFactor: null };
  }, [loadProfile]);

  // Resolves and stores the session's state. Only the newest call wins, so overlapping
  // updates (e.g. sign-in plus the auth listener) can't leave stale state behind.
  // A call that a newer one overtook returns the newer call's result instead of its own:
  // its own was never stored, and the sign-in page would otherwise move on (to /verify)
  // before the app knew a code was pending, and get sent back to sign in again.
  const applySession = useCallback((signedInUser) => {
    const requestId = ++requestIdRef.current;
    const isCurrent = () => mountedRef.current && requestId === requestIdRef.current;
    const overtaken = () => mountedRef.current && !isCurrent() && latestRequestRef.current !== request;
    const request = (async () => {
      try {
        const state = await resolveSession(signedInUser);
        if (isCurrent()) {
          setAuthUser(state.authUser);
          setUser(state.user);
          setSecondFactor(state.secondFactor);
          setAuthError('');
          setIsLoading(false);
        }
        if (overtaken()) return latestRequestRef.current;
        return state;
      } catch (error) {
        if (overtaken()) return latestRequestRef.current;
        if (isCurrent()) {
          console.error('Unable to load the signed-in account:', error);
          setAuthUser(signedInUser);
          setUser(null);
          setSecondFactor(null);
          setAuthError('Could not load your account profile. Check the Supabase database setup and try again.');
          setIsLoading(false);
        }
        throw error;
      }
    })();
    latestRequestRef.current = request;
    return request;
  }, [resolveSession]);

  useEffect(() => {
    mountedRef.current = true;
    if (!isSupabaseConfigured) {
      setAuthError('Supabase is not configured. Add the project URL and publishable key to .env.local, then restart the app.');
      setIsLoading(false);
      return undefined;
    }

    // supabase-js warns against calling Supabase from inside this callback (it can
    // deadlock), so the work runs right after it. Token refreshes don't change anything
    // that's shown, so they're skipped.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'TOKEN_REFRESHED') return;
      lastAuthEventRef.current = event;
      setTimeout(() => { applySession(session?.user || null).catch(() => {}); }, 0);
    });

    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (error) throw error;
        // applySession shows its own errors.
        return applySession(data.session?.user || null).catch(() => {});
      })
      .catch((error) => {
        if (mountedRef.current) {
          console.error('Unable to restore the Supabase session:', error);
          setAuthError('Could not restore your sign-in session. Please try signing in again.');
          setIsLoading(false);
        }
      });

    return () => {
      mountedRef.current = false;
      subscription.unsubscribe();
    };
  }, [applySession]);

  const signInWithPassword = async (email, password, remember) => {
    // Set first, so the new session is saved to the right storage (see lib/supabase.js).
    setRememberMe(remember);
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return { ok: false, error: error.message };
    return { ok: true, signedInUser: data.user };
  };

  const finishSignIn = async (signedInUser) => {
    try {
      let state = await applySession(signedInUser);
      // An auth event handled during sign-in (a late one, or one from another tab) can leave
      // the stored state signed out although this tab holds the new session. The sign-in
      // page would then have nowhere to go and stay put. Check the live session once more.
      if (!state.authUser) {
        console.warn(`Sign-in was overtaken by a signed-out state (last auth event: ${lastAuthEventRef.current}). Checking the session again.`);
        const { data } = await supabase.auth.getSession();
        if (data.session?.user) state = await applySession(data.session.user);
      }
      if (!state.authUser) return { ok: false, error: 'You were signed out before sign-in finished. Please sign in again.' };
      return { ok: true, user: state.user, needsSecondFactor: Boolean(state.secondFactor) };
    } catch (error) {
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
      return { ok: false, error: `Signed in, but could not load your account: ${error.message}` };
    }
  };

  // Returns needsSecondFactor when the user still has to enter a code (the /verify page).
  const login = async (email, password, remember = true) => {
    if (!supabase) return NOT_CONFIGURED;
    try {
      const result = await signInWithPassword(email, password, remember);
      if (!result.ok) return result;
      return finishSignIn(result.signedInUser);
    } catch (error) {
      return { ok: false, error: error.message || 'Unable to sign in.' };
    }
  };

  // Signing in without the password: a 6-digit code emailed to the DLSU-D inbox.
  // Answers the same way whether or not the email has an account.
  const sendLoginCode = (email) => {
    if (!supabase) return Promise.resolve(NOT_CONFIGURED);
    return apiFetch('/api/sign-in-code/send', { method: 'POST', body: JSON.stringify({ email: email.trim() }) });
  };

  // The code signs in and counts as the second step, so the person lands straight on their
  // dashboard (with or without an authenticator app).
  const loginWithCode = async (email, code, remember = true) => {
    if (!supabase) return NOT_CONFIGURED;
    try {
      // Set first, so the new session is saved to the right storage (see lib/supabase.js).
      setRememberMe(remember);
      const { data, error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code, type: 'email' });
      if (error) return { ok: false, error: /expired|invalid/i.test(error.message) ? 'That code is wrong or has expired. Check the latest email, or ask for a new code.' : error.message };
      const completed = await apiFetch('/api/sign-in-code/complete', { method: 'POST' });
      if (!completed.ok) {
        await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
        return { ok: false, error: completed.error };
      }
      return finishSignIn(data.user);
    } catch (error) {
      return { ok: false, error: error.message || 'Unable to sign in.' };
    }
  };

  // Signing in without the password: email + the code from the authenticator app. Supabase
  // only checks that code for a signed-in session, so the API opens one and returns it.
  // It's aal2, so it's past the second step too.
  const loginWithAuthenticator = async (email, code, remember = true) => {
    if (!supabase) return NOT_CONFIGURED;
    try {
      const result = await apiFetch('/api/sign-in-code/authenticator', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), code }),
      });
      if (!result.ok) return result;
      // Set first, so the new session is saved to the right storage (see lib/supabase.js).
      setRememberMe(remember);
      const { data, error } = await supabase.auth.setSession({ access_token: result.access_token, refresh_token: result.refresh_token });
      if (error) return { ok: false, error: error.message };
      return finishSignIn(data.user);
    } catch (error) {
      return { ok: false, error: error.message || 'Unable to sign in.' };
    }
  };

  const logout = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw error;
  };

  // Calls this app's API (server.js) as the signed-in user.
  const apiFetch = useCallback(async (path, options = {}) => {
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      const response = await fetch(path, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(options.headers || {}),
        },
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) return { ...body, ok: false, status: response.status, error: body.error || `Request failed (${response.status}).` };
      return { ...body, ok: true };
    } catch (error) {
      return { ok: false, error: error.message || 'Could not reach the server.' };
    }
  }, []);

  // Second step, option 1: a 6-digit code emailed to the account's DLSU-D inbox.
  const sendEmailCode = () => apiFetch('/api/2fa/email/send', { method: 'POST' });

  const verifyEmailCode = async (code) => {
    const result = await apiFetch('/api/2fa/email/verify', { method: 'POST', body: JSON.stringify({ code }) });
    if (!result.ok) return result;
    return finishSignIn(authUser);
  };

  // Second step, option 2: a code from the authenticator app (makes the session aal2).
  const verifyTotp = async (code) => {
    if (!secondFactor?.totpFactorId) return { ok: false, error: 'No authenticator app is set up for this account.' };
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: secondFactor.totpFactorId, code });
    if (error) return { ok: false, error: error.message };
    return finishSignIn(authUser);
  };

  // Authenticator app setup (Profile page).
  const getTotpFactor = async () => {
    try {
      return { ok: true, factor: await findTotpFactor() };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  // Starts setup: returns a QR code to scan and the secret for typing in by hand.
  const enrollTotp = async () => {
    try {
      // A setup that was started and abandoned would block a new one.
      const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
      if (listError) throw listError;
      await Promise.all((factors?.all || [])
        .filter((factor) => factor.factor_type === 'totp' && factor.status !== 'verified')
        .map((factor) => supabase.auth.mfa.unenroll({ factorId: factor.id })));

      const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Authenticator app' });
      if (error) throw error;
      return { ok: true, factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
    } catch (error) {
      return { ok: false, error: error.message || 'Unable to start the setup.' };
    }
  };

  const confirmTotp = async (factorId, code) => {
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
    return error ? { ok: false, error: error.message } : { ok: true };
  };

  const cancelTotpSetup = async (factorId) => {
    await supabase.auth.mfa.unenroll({ factorId }).catch(() => {});
  };

  // Removing a working authenticator needs a current code from it.
  const removeTotp = async (factorId, code) => {
    const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
    if (verifyError) return { ok: false, error: verifyError.message };
    const { error } = await supabase.auth.mfa.unenroll({ factorId });
    return error ? { ok: false, error: error.message } : { ok: true };
  };

  // Supabase won't change the password of an account with an authenticator app until the
  // session has used it (aal2). Signing in with the emailed code, or with a reset link,
  // leaves the session at aal1, so the app's code has to be entered first.
  const passwordChangeNeedsAppCode = async () => {
    try {
      const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (error) throw error;
      if (data.nextLevel !== 'aal2' || data.currentLevel === 'aal2') return { ok: true, needed: false, factorId: null };
      const factor = await findTotpFactor();
      return { ok: true, needed: Boolean(factor), factorId: factor?.id || null };
    } catch (error) {
      return { ok: false, needed: false, factorId: null, error: error.message };
    }
  };

  // Enters the authenticator code for this session (it becomes aal2, which also completes
  // the second sign-in step). Returns the signed-in profile as `user`.
  const confirmAppCode = async (factorId, code) => {
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
    if (error) return { ok: false, error: error.message };
    const { data } = await supabase.auth.getUser();
    return finishSignIn(data.user || authUser);
  };

  const requestPasswordReset = async (email) => {
    if (!supabase) return NOT_CONFIGURED;
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      return error ? { ok: false, error: error.message } : { ok: true };
    } catch (error) {
      return { ok: false, error: error.message || 'Unable to request a password reset.' };
    }
  };

  // The current password is checked on a separate, throwaway session, so the signed-in
  // session (and its finished second step) stays as it is.
  const changePassword = async (currentPassword, password) => {
    if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
    try {
      const checker = createIsolatedClient();
      const { error: reauthError } = await checker.auth.signInWithPassword({ email: user.email, password: currentPassword });
      if (reauthError) return { ok: false, error: 'Your current password is incorrect.' };
      await checker.auth.signOut({ scope: 'local' }).catch(() => {});

      const { error } = await supabase.auth.updateUser({ password });
      return error ? { ok: false, error: error.message } : { ok: true };
    } catch (error) {
      return { ok: false, error: error.message || 'Unable to update your password.' };
    }
  };

  // Sets the password from a reset or invite link (the session the link created).
  const updatePassword = async (password) => {
    if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
    try {
      const { error } = await supabase.auth.updateUser({ password });
      return error ? { ok: false, error: error.message } : { ok: true };
    } catch (error) {
      return { ok: false, error: error.message || 'Unable to update your password.' };
    }
  };

  // Updates the switch at once, then saves; restores the old value if the save fails.
  const updateNotificationPreference = async (key, value) => {
    const column = NOTIFICATION_PREF_COLUMNS[key];
    if (!supabase || !user || !column) return { ok: false, error: 'Unable to save this preference.' };
    const previous = user.notificationPrefs?.[key];
    const setPref = (next) => setUser((current) => (
      current ? { ...current, notificationPrefs: { ...current.notificationPrefs, [key]: next } } : current
    ));
    setPref(value);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({ [column]: value })
        .eq('id', user.id)
        .select('id');
      if (error) throw error;
      if (!data?.length) throw new Error('The preference was not saved. Check that the latest database migration is applied.');
      return { ok: true };
    } catch (error) {
      setPref(previous);
      return { ok: false, error: error.message || 'Unable to save this preference.' };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authUser,
        secondFactor,
        isLoading,
        authError,
        login,
        sendLoginCode,
        loginWithCode,
        loginWithAuthenticator,
        logout,
        apiFetch,
        sendEmailCode,
        verifyEmailCode,
        verifyTotp,
        getTotpFactor,
        enrollTotp,
        confirmTotp,
        cancelTotpSetup,
        removeTotp,
        passwordChangeNeedsAppCode,
        confirmAppCode,
        requestPasswordReset,
        changePassword,
        updatePassword,
        updateNotificationPreference,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
