import React, { createContext, useContext, useEffect, useState } from 'react';
import { loadJSON, saveJSON } from '../lib/storage';

const ThemeContext = createContext(null);

const prefersDark = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;

// index.html applies the class before the first paint; this mirrors the same rule:
// a saved choice wins, otherwise follow the operating system.
function initialTheme() {
  const stored = loadJSON('theme', null);
  if (stored === 'dark' || stored === 'light') return stored;
  return prefersDark() ? 'dark' : 'light';
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(initialTheme);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Until the user picks a theme, keep following OS changes.
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!media) return undefined;
    const handleChange = (event) => {
      if (loadJSON('theme', null) == null) setThemeState(event.matches ? 'dark' : 'light');
    };
    media.addEventListener?.('change', handleChange);
    return () => media.removeEventListener?.('change', handleChange);
  }, []);

  const setTheme = (value) => {
    saveJSON('theme', value);
    setThemeState(value);
  };

  const toggleTheme = () => {
    document.documentElement.classList.add('theme-transition');
    setTheme(theme === 'dark' ? 'light' : 'dark');
    window.setTimeout(() => document.documentElement.classList.remove('theme-transition'), 260);
  };

  return <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
