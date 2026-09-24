import React, { createContext, useContext, useEffect, useState } from 'react';
import { loadJSON, saveJSON } from '../lib/storage';

const LanguageContext = createContext(null);

const STRINGS = {
  en: {
    dashboard: 'Dashboard', submitReport: 'Submit Report', reportTracking: 'Report Tracking',
    analytics: 'Analytics', adminDashboard: 'Admin Dashboard', facilitiesStaff: 'Facilities Staff',
    notifications: 'Notifications', profile: 'Profile', help: 'Help', logout: 'Logout',
    backToSite: 'Back to Site', welcomeBack: 'Welcome back', reportConcern: 'Report a Concern',
    learnMore: 'Learn More', login: 'Login', register: 'Register',
  },
  fil: {
    dashboard: 'Dashboard', submitReport: 'Magsumite ng Ulat', reportTracking: 'Subaybayan ang Ulat',
    analytics: 'Analitika', adminDashboard: 'Admin Dashboard', facilitiesStaff: 'Kawani ng Pasilidad',
    notifications: 'Mga Abiso', profile: 'Profile', help: 'Tulong', logout: 'Mag-logout',
    backToSite: 'Bumalik sa Site', welcomeBack: 'Maligayang pagbabalik', reportConcern: 'Mag-ulat ng Isyu',
    learnMore: 'Alamin Pa', login: 'Mag-login', register: 'Magrehistro',
  },
  ceb: {
    dashboard: 'Dashboard', submitReport: 'Isumiter ang Report', reportTracking: 'Susihon ang Report',
    analytics: 'Analytics', adminDashboard: 'Admin Dashboard', facilitiesStaff: 'Kawani sa Pasilidad',
    notifications: 'Mga Pahibalo', profile: 'Profile', help: 'Tabang', logout: 'Log-out',
    backToSite: 'Balik sa Site', welcomeBack: 'Maayong pagbalik', reportConcern: 'I-report ang Problema',
    learnMore: 'Alamon Pa', login: 'Login', register: 'Pag-rehistro',
  },
};

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => loadJSON('language', 'en'));

  useEffect(() => saveJSON('language', lang), [lang]);

  const t = (key) => STRINGS[lang]?.[key] ?? STRINGS.en[key] ?? key;

  return <LanguageContext.Provider value={{ lang, setLang, t }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
