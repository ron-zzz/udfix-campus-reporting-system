import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

// Reset and invite links arrive as #access_token=…&type=recovery|invite. Read the type
// before supabase-js reads and clears the hash, so the app can open the right page even
// when Supabase sends the link to the Site URL instead of /reset-password or /set-password.
export const authLinkType = (() => {
  if (typeof window === 'undefined') return null;
  const type = new URLSearchParams(window.location.hash.replace(/^#/, '')).get('type');
  return type === 'recovery' || type === 'invite' ? type : null;
})();

// "Remember me": the saved choice decides whether the session goes to localStorage
// (survives closing the browser) or sessionStorage (gone when the tab closes).
// No saved choice counts as remember, so invite and password-reset links keep working.
const REMEMBER_KEY = 'udfix-remember-me';

function safely(action, fallback = null) {
  try {
    return action();
  } catch {
    return fallback; // Storage blocked (private mode, site data disabled).
  }
}

export function hasRememberChoice() {
  return safely(() => window.localStorage.getItem(REMEMBER_KEY) !== null, false);
}

export function getRememberMe() {
  return safely(() => window.localStorage.getItem(REMEMBER_KEY) !== '0', true);
}

export function setRememberMe(remember) {
  safely(() => window.localStorage.setItem(REMEMBER_KEY, remember ? '1' : '0'));
}

const rememberStorage = {
  getItem: (key) => safely(() => window.localStorage.getItem(key) ?? window.sessionStorage.getItem(key)),
  setItem: (key, value) => safely(() => {
    const [target, other] = getRememberMe()
      ? [window.localStorage, window.sessionStorage]
      : [window.sessionStorage, window.localStorage];
    target.setItem(key, value);
    other.removeItem(key);
  }),
  removeItem: (key) => safely(() => {
    window.localStorage.removeItem(key);
    window.sessionStorage.removeItem(key);
  }),
};

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, { auth: { storage: rememberStorage } })
  : null;

// A short-lived client that never touches the signed-in session: used to check a
// password (e.g. "current password" on the Profile page) without replacing the current
// session, which would have to pass the second sign-in step again.
export function createIsolatedClient() {
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'udfix-password-check' },
  });
}
