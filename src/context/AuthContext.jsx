import React, { createContext, useContext, useEffect, useState } from 'react';
import { loadJSON, saveJSON } from '../lib/storage';

const AuthContext = createContext(null);

const demoModeEnabled = import.meta.env.VITE_DEMO_MODE !== 'false' && import.meta.env.VITE_DEMO_MODE !== '0';
const demoAdminUsername = (import.meta.env.VITE_DEMO_ADMIN_USERNAME || 'admin').trim();
const demoAdminPassword = (import.meta.env.VITE_DEMO_ADMIN_PASSWORD || 'Admin123!').trim();

const DEFAULT_USERS = [
  { email: 'student@edu.ph', password: 'student123', name: 'Student User', role: 'student', initials: 'SU' },
  { email: 'admin@edu.ph', password: demoAdminPassword || 'Admin123!', name: 'Admin User', role: 'admin', initials: 'AU' },
  { email: 'facilities@edu.ph', password: 'facilities123', name: 'Facilities User', role: 'facilities', initials: 'FU' },
];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => loadJSON('currentUser', null));
  const [users] = useState(() => {
    const existing = loadJSON('users', null);
    if (existing) return existing;
    saveJSON('users', DEFAULT_USERS);
    return DEFAULT_USERS;
  });

  useEffect(() => saveJSON('currentUser', user), [user]);

  const login = (email, password) => {
    const found = users.find((u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
    if (found) {
      setUser(found);
      return { ok: true, user: found };
    }
    return { ok: false, error: 'Invalid email or password.' };
  };

  const adminLogin = (username, password) => {
    const normalizedUsername = (username || '').trim();
    const normalizedPassword = (password || '').trim();

    if (!normalizedUsername || !normalizedPassword) {
      return { ok: false, error: 'Username and password are required.' };
    }

    if (!demoModeEnabled) {
      return { ok: false, error: 'Demo administrator mode is disabled.' };
    }

    const isValid = normalizedUsername === demoAdminUsername && normalizedPassword === demoAdminPassword;
    if (!isValid) {
      return { ok: false, error: 'Invalid administrator username or password.' };
    }

    const adminUser = {
      email: 'admin@edu.ph',
      password: demoAdminPassword,
      name: 'Administrator',
      role: 'admin',
      initials: 'AD',
    };

    setUser(adminUser);
    return { ok: true, user: adminUser };
  };

  const loginAsRole = (role) => {
    const found = users.find((u) => u.role === role);
    if (found) setUser(found);
  };

  const register = (name, email, password) => {
    if (users.find((u) => u.email.toLowerCase() === email.toLowerCase())) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    const initials = name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
    const newUser = { email, password, name, role: 'student', initials };
    users.push(newUser);
    saveJSON('users', users);
    setUser(newUser);
    return { ok: true, user: newUser };
  };

  const logout = () => setUser(null);

  return (
    <AuthContext.Provider value={{ user, setUser, login, adminLogin, register, logout, loginAsRole, users }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
