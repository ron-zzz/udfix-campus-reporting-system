import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const AuthContext = createContext(null);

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

    const name = profile.display_name || authUser.user_metadata?.full_name || authUser.email || 'User';
    const mappedUser = {
      id: authUser.id,
      email: authUser.email,
      name,
      role: profile.role,
      // Display label only (student, faculty or staff); access comes from role.
      affiliation: profile.affiliation || 'student',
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

  const login = async (email, password) => {
    if (!supabase) return { ok: false, error: 'Supabase is not configured. Add its URL and publishable key to .env.local.' };
    let data;
    try {
      const result = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (result.error) return { ok: false, error: result.error.message };
      data = result.data;
    } catch (error) {
      return { ok: false, error: error.message || 'Unable to sign in.' };
    }

    try {
      const signedInUser = await loadProfile(data.user);
      setUser(signedInUser);
      setAuthError('');
      return { ok: true, user: signedInUser };
    } catch (error) {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) console.error('Unable to close a session with an invalid profile:', signOutError);
      return { ok: false, error: `Signed in, but could not load your profile: ${error.message}` };
    }
  };

  const adminLogin = async (email, password) => {
    const result = await login(email, password);
    if (!result.ok) return result;
    if (result.user.role !== 'admin') {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Unable to close a non-admin session from the admin login page:', error);
        return { ok: false, error: `This account has no administrator access, and sign-out failed: ${error.message}` };
      }
      return { ok: false, error: 'This account does not have administrator access.' };
    }
    return result;
  };

  const register = async (name, email, password, affiliation = 'student') => {
    if (!supabase) return { ok: false, error: 'Supabase is not configured. Add its URL and publishable key to .env.local.' };
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          // handle_new_user copies affiliation into the profile (unknown values become student).
          data: { full_name: name.trim(), affiliation },
          emailRedirectTo: `${window.location.origin}/login`,
        },
      });
      if (error) return { ok: false, error: error.message };

      if (data.session && data.user) {
        const signedInUser = await loadProfile(data.user);
        setUser(signedInUser);
        return { ok: true, user: signedInUser, needsConfirmation: false };
      }
      return { ok: true, needsConfirmation: true };
    } catch (error) {
      return { ok: false, error: error.message || 'Unable to create the account.' };
    }
  };

  const logout = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  const requestPasswordReset = async (email) => {
    if (!supabase) return { ok: false, error: 'Supabase is not configured. Add its URL and publishable key to .env.local.' };
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      return error ? { ok: false, error: error.message } : { ok: true };
    } catch (error) {
      return { ok: false, error: error.message || 'Unable to request a password reset.' };
    }
  };

  const changePassword = async (currentPassword, password) => {
    if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
    try {
      const { error: reauthError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });
      if (reauthError) return { ok: false, error: 'Your current password is incorrect.' };
      const { error } = await supabase.auth.updateUser({ password });
      return error ? { ok: false, error: error.message } : { ok: true };
    } catch (error) {
      return { ok: false, error: error.message || 'Unable to update your password.' };
    }
  };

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
        isLoading,
        authError,
        login,
        adminLogin,
        register,
        logout,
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
