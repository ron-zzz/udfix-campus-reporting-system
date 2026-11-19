// Plain-JS application state for UD-Fix, backed by localStorage.
// This replaces the old React Context providers with simple objects + functions.

import { SEED_REPORTS, SEED_NOTIFICATIONS, normalizeSeverity } from './data.js';

const NS = 'udfix:';

export function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(NS + key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function saveJSON(key, value) {
  try {
    localStorage.setItem(NS + key, JSON.stringify(value));
  } catch {
    // storage full or unavailable — fail silently for this demo app
  }
}

export function clearAllStorage() {
  Object.keys(localStorage).filter((k) => k.startsWith(NS)).forEach((k) => localStorage.removeItem(k));
}

// ---------- Demo mode / admin credentials ----------
const DEMO_ENV = (typeof window !== 'undefined' && window.UD_FIX_ENV) || {};
const DEMO_MODE = String(DEMO_ENV.VITE_DEMO_MODE ?? 'true').toLowerCase() === 'true';
const DEMO_ADMIN_USERNAME = String(DEMO_ENV.VITE_DEMO_ADMIN_USERNAME ?? 'admin');
const DEMO_ADMIN_PASSWORD = String(DEMO_ENV.VITE_DEMO_ADMIN_PASSWORD ?? 'Admin123!');

const DEFAULT_USERS = [
  { email: 'student@edu.ph', password: '', name: 'Student User', role: 'student', initials: 'SU' },
  { email: 'admin@edu.ph', password: DEMO_ADMIN_PASSWORD, name: 'Administrator', role: 'admin', initials: 'AD' },
  { email: 'facilities@edu.ph', password: '', name: 'Facilities User', role: 'facilities', initials: 'FU' },
];

function isSchoolEmail(value) {
  return typeof value === 'string' && /^[^\s@]+@edu\.ph$/i.test(value.trim());
}

// ---------- Auth ----------
export const auth = {
  user: loadJSON('currentUser', null),
  users: loadJSON('users', null) || (() => { saveJSON('users', DEFAULT_USERS); return DEFAULT_USERS; })(),

  login(email) {
    const value = (email || '').trim();
    if (!value) {
      return { ok: false, error: 'Please enter a valid school email address ending in @edu.ph.' };
    }
    if (!isSchoolEmail(value)) {
      return { ok: false, error: 'Please enter a valid school email address ending in @edu.ph.' };
    }

    const existing = this.users.find((u) => u.email.toLowerCase() === value.toLowerCase());
    const user = existing || {
      email: value,
      name: value.split('@')[0].replace(/[._-]/g, ' '),
      role: 'student',
      initials: (value.split('@')[0].slice(0, 2) || 'ST').toUpperCase(),
    };

    this.setUser(user);
    return { ok: true, user };
  },

  adminLogin(username, password) {
    const u = (username || '').trim();
    const p = (password || '').trim();
    if (!u || !p) return { ok: false, error: 'Username and password are required.' };
    if (!DEMO_MODE) return { ok: false, error: 'Demo administrator mode is disabled.' };
    if (u !== DEMO_ADMIN_USERNAME || p !== DEMO_ADMIN_PASSWORD) {
      return { ok: false, error: 'Invalid administrator username or password.' };
    }
    const adminUser = { email: 'admin@edu.ph', password: DEMO_ADMIN_PASSWORD, name: 'Administrator', role: 'admin', initials: 'AD' };
    this.setUser(adminUser);
    return { ok: true, user: adminUser };
  },

  loginAsRole(role) {
    const found = this.users.find((u) => u.role === role);
    if (found) this.setUser(found);
  },

  register(email) {
    const value = (email || '').trim();
    if (!isSchoolEmail(value)) {
      return { ok: false, error: 'Please enter a valid school email address ending in @edu.ph.' };
    }
    if (this.users.find((u) => u.email.toLowerCase() === value.toLowerCase())) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    const initials = (value.split('@')[0].slice(0, 2) || 'ST').toUpperCase();
    const newUser = { email: value, name: value.split('@')[0].replace(/[._-]/g, ' '), role: 'student', initials };
    this.users.push(newUser);
    saveJSON('users', this.users);
    this.setUser(newUser);
    return { ok: true, user: newUser };
  },

  logout() {
    this.setUser(null);
  },

  setUser(user) {
    this.user = user;
    saveJSON('currentUser', user);
  },
};

// ---------- Reports & notifications ----------
let nextIdCounter = SEED_REPORTS.length + 1;

export const reportsStore = {
  reports: loadJSON('reports', SEED_REPORTS).map((report) => ({
    ...report,
    severity: normalizeSeverity(report.severity),
  })),
  notifications: loadJSON('notifications', SEED_NOTIFICATIONS),

  persist() {
    saveJSON('reports', this.reports);
    saveJSON('notifications', this.notifications);
  },

  addReport(report) {
    const id = `ICT-2026-${String(nextIdCounter++).padStart(3, '0')}`;
    const today = new Date().toISOString().slice(0, 10);
    const newReport = {
      id,
      date: today,
      status: 'Submitted',
      comments: [],
      timeline: [{ status: 'Submitted', date: today }],
      images: report.images || 0,
      ...report,
    };
    this.reports = [newReport, ...this.reports];
    this.addNotification({ title: 'Report submitted', body: `${id} has been submitted for review.`, type: 'info' });
    this.persist();
    return newReport;
  },

  updateReport(id, updates) {
    this.reports = this.reports.map((r) => {
      if (r.id !== id) return r;
      const updated = { ...r, ...updates };
      if (updates.status && updates.status !== r.status) {
        updated.timeline = [...(r.timeline || []), { status: updates.status, date: new Date().toISOString().slice(0, 10) }];
      }
      return updated;
    });
    this.persist();
  },

  addComment(id, author, text) {
    this.reports = this.reports.map((r) =>
      r.id === id ? { ...r, comments: [...(r.comments || []), { author, text, date: new Date().toISOString().slice(0, 10) }] } : r
    );
    this.persist();
  },

  addNotification(notif) {
    this.notifications = [{ id: 'n' + Date.now(), read: false, date: 'Just now', ...notif }, ...this.notifications];
    this.persist();
  },

  markNotificationRead(id) {
    this.notifications = this.notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    this.persist();
  },

  markAllNotificationsRead() {
    this.notifications = this.notifications.map((n) => ({ ...n, read: true }));
    this.persist();
  },
};

// ---------- Theme ----------
export const themeStore = {
  theme: loadJSON('theme', 'dark'),
  apply() {
    document.documentElement.classList.toggle('light', this.theme === 'light');
    document.documentElement.classList.toggle('dark', this.theme === 'dark');
    saveJSON('theme', this.theme);
  },
  toggle() {
    this.theme = this.theme === 'dark' ? 'light' : 'dark';
    this.apply();
  },
  set(t) {
    this.theme = t;
    this.apply();
  },
};

// ---------- Language ----------
const STRINGS = {
  en: { dashboard: 'Dashboard', submitReport: 'Submit Report', reportTracking: 'Report Tracking', analytics: 'Analytics', adminDashboard: 'Admin Dashboard', facilitiesStaff: 'Facilities Staff', notifications: 'Notifications', profile: 'Profile', help: 'Help', logout: 'Logout', backToSite: 'Back to Site', welcomeBack: 'Welcome back', reportConcern: 'Report a Concern', learnMore: 'Learn More', login: 'Login', register: 'Register' },
  fil: { dashboard: 'Dashboard', submitReport: 'Magsumite ng Ulat', reportTracking: 'Subaybayan ang Ulat', analytics: 'Analitika', adminDashboard: 'Admin Dashboard', facilitiesStaff: 'Kawani ng Pasilidad', notifications: 'Mga Abiso', profile: 'Profile', help: 'Tulong', logout: 'Mag-logout', backToSite: 'Bumalik sa Site', welcomeBack: 'Maligayang pagbabalik', reportConcern: 'Mag-ulat ng Isyu', learnMore: 'Alamin Pa', login: 'Mag-login', register: 'Magrehistro' },
  ceb: { dashboard: 'Dashboard', submitReport: 'Isumiter ang Report', reportTracking: 'Susihon ang Report', analytics: 'Analytics', adminDashboard: 'Admin Dashboard', facilitiesStaff: 'Kawani sa Pasilidad', notifications: 'Mga Pahibalo', profile: 'Profile', help: 'Tabang', logout: 'Log-out', backToSite: 'Balik sa Site', welcomeBack: 'Maayong pagbalik', reportConcern: 'I-report ang Problema', learnMore: 'Alamon Pa', login: 'Login', register: 'Pag-rehistro' },
};

export const langStore = {
  lang: loadJSON('language', 'en'),
  t(key) {
    return STRINGS[this.lang]?.[key] ?? STRINGS.en[key] ?? key;
  },
  set(code) {
    this.lang = code;
    saveJSON('language', code);
  },
};

// ---------- Toasts ----------
let toastIdCounter = 0;
export function addToast(message, type = 'info') {
  const id = ++toastIdCounter;
  const container = document.getElementById('toast-container');
  if (!container) return;
  const icons = { success: 'OK', info: 'Info', warning: 'Alert', error: 'Error' };
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.innerHTML = `<span class="toast-icon">${icons[type] || icons.info}</span><span class="toast-msg">${message}</span><button class="toast-close" aria-label="Dismiss">Close</button>`;
  el.querySelector('.toast-close').addEventListener('click', () => el.remove());
  container.appendChild(el);
  setTimeout(() => el.remove(), 4000);
}
