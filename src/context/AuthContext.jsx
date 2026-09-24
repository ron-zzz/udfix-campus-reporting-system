import React, { createContext, useContext, useEffect, useState } from 'react';
import { loadJSON, saveJSON } from '../lib/storage';

const AuthContext = createContext(null);

const DEFAULT_USERS = [
  { email: 'student@dlsud.edu.ph', password: 'student123', name: 'Maria Santos', role: 'student', initials: 'MS' },
  { email: 'admin@dlsud.edu.ph', password: 'admin123', name: 'Ramon Cruz', role: 'admin', initials: 'RC' },
  { email: 'facilities@dlsud.edu.ph', password: 'facilities123', name: 'Jose Bautista', role: 'facilities', initials: 'JB' },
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
    <AuthContext.Provider value={{ user, setUser, login, register, logout, loginAsRole, users }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
