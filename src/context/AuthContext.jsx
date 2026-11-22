import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { loadSession, removeSession, saveSession } from '../lib/storage';

const AuthContext = createContext(null);

// Remembers, across the trip to Microsoft and back, that sign-in started on the admin
// login page, so /auth/callback can refuse accounts without administrator access.
const AUTH_INTENT_KEY = 'authIntent';

// Whether the sign-in that just came back from Microsoft started on the admin login page.
// Reading has no side effects (safe in StrictMode); clear it separately once handled.
export const isAdminSignIn = () => loadSession(AUTH_INTENT_KEY, null) === 'admin';
export const clearSignInIntent = () => removeSession(AUTH_INTENT_KEY);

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

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  const loadProfile = useCallback(async (authUser) => {
    if (!authUser) {
      setUser(null);
      return null;
    }

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .single();

    if (error) throw error;

    const name = profile.display_name || authUser.user_metadata?.full_name || authUser.user_metadata?.name
      || authUser.email || 'User';
    const mappedUser = {
      id: authUser.id,
      email: authUser.email,
      name,
      role: profile.role,
      // Display label only (student, faculty or staff); access comes from role.
      affiliation: profile.affiliation || 'student',
      // False only for Microsoft sign-ups that haven't picked Student / Faculty / Staff yet.
      affiliationConfirmed: profile.affiliation_confirmed !== false,
      initials: initialsFor(name),
      notificationPrefs: readNotificationPrefs(profile),
    };
    return mappedUser;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthError('Supabase is not configured. Add the project URL and publishable key to .env.local, then restart the app.');
      setIsLoading(false);
      return undefined;
    }

    let active = true;
    let requestId = 0;
    const syncAuthUser = async (authUser) => {
      const currentRequest = ++requestId;
      try {
        const mappedUser = await loadProfile(authUser);
        if (active && currentRequest === requestId) {
          setUser(mappedUser);
          setAuthError('');
          setIsLoading(false);
        }
      } catch (error) {
        if (active && currentRequest === requestId) {
          console.error('Unable to load the signed-in user profile:', error);
          setUser(null);
          setAuthError('Could not load your account profile. Check the Supabase database setup and try again.');
          setIsLoading(false);
        }
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      void syncAuthUser(session?.user || null);
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) throw error;
      return syncAuthUser(data.session?.user || null);
    }).catch((error) => {
      if (active) {
        console.error('Unable to restore the Supabase session:', error);
        setAuthError('Could not restore your sign-in session. Please try signing in again.');
        setIsLoading(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  // Sends the browser to Microsoft. Supabase brings it back to /auth/callback, where
  // supabase-js reads the session from the URL and AuthCallback finishes signing in.
  // There's no sign-up: sign-ups are off in Supabase, so only accounts an admin added
  // (with the same @dlsud.edu.ph email) can sign in.
  const signInWithMicrosoft = async ({ admin = false } = {}) => {
    if (!supabase) return { ok: false, error: 'Supabase is not configured. Add its URL and publishable key to .env.local.' };
    if (admin) saveSession(AUTH_INTENT_KEY, 'admin');
    else removeSession(AUTH_INTENT_KEY);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'azure',
        options: {
          // Supabase needs the account's email address to match the user.
          scopes: 'email',
          redirectTo: `${window.location.origin}/auth/callback`,
          // Skips Microsoft's "which organization?" lookup and opens DLSU-D's sign-in page.
          queryParams: { domain_hint: 'dlsud.edu.ph' },
        },
      });
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message || 'Unable to start Microsoft sign-in.' };
    }
  };

  const logout = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  // The one-time Student / Faculty / Staff choice for accounts created through Microsoft
  // (confirm_own_affiliation refuses once a label is set).
  const confirmAffiliation = async (affiliation) => {
    if (!supabase || !user) return { ok: false, error: 'Unable to save your choice.' };
    try {
      const { error } = await supabase.rpc('confirm_own_affiliation', { p_affiliation: affiliation });
      if (error) throw error;
      setUser((current) => (current ? { ...current, affiliation, affiliationConfirmed: true } : current));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message || 'Unable to save your choice.' };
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
        isLoading,
        authError,
        signInWithMicrosoft,
        logout,
        confirmAffiliation,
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
