import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const AuthContext = createContext(null);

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
      .select('display_name, role')
      .eq('id', authUser.id)
      .single();

    if (error) throw error;

    const name = profile.display_name || authUser.user_metadata?.full_name || authUser.email || 'User';
    const mappedUser = {
      id: authUser.id,
      email: authUser.email,
      name,
      role: profile.role,
      initials: initialsFor(name),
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

  const register = async (name, email, password) => {
    if (!supabase) return { ok: false, error: 'Supabase is not configured. Add its URL and publishable key to .env.local.' };
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: name.trim() },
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
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
